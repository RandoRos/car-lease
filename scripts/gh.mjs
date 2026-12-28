// node scripts/gh.mjs <command> … [--dry-run]   (#49)
//
// Dev-only GitHub CLI for the routine chores in AGENTS.md's workflow, so they
// don't need a model: status labels, plan comments, opening a PR, waiting for
// `verify`, post-merge sync and cleanup. REST API via Node's global fetch;
// the token comes from GITHUB_PERSONAL_ACCESS_TOKEN and is only ever put in
// the Authorization header. Every printed line also passes through redact().
//
// There is no merge command, by design: only the owner merges, in the UI.
//
// --dry-run never touches the network or changes git: it prints each API
// call (method, path, body summary) and each mutating git/npm command, and
// feeds the next step a placeholder response (dryRunResponse). Read-only git
// commands (worktree list, status, rev-parse) still run.
//
// Exit codes: 0 ok, 1 an action failed or was refused, 2 usage.
// Decisions (label swap, body checks, check runs, worktrees) are pure in
// src/domain/gh.ts (unit-tested); scripts/gh.test.mjs drives main() with a
// fake fetch and git. Node ≥ 22.18 runs it directly; on 22.12–22.17 use
// `npm run gh -- …` (type stripping flag).
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  bodyProblems,
  CHECK_NAME,
  ciState,
  cleanupDecision,
  closesIssue,
  DEFAULT_BRANCH,
  dryRunResponse,
  failingStep,
  openTable,
  parseDuration,
  parseWorktrees,
  redact,
  replaceLastFence,
  repoFromRemote,
  statusLabelError,
  statusLabelPlan,
  summarizeBody,
  worktreeForBranch,
} from "../src/domain/gh.ts";
import { lastLines } from "../src/domain/verifyOnStop.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const API = "https://api.github.com";
const POLL_MS = 15_000;
const REQUEST_TIMEOUT_MS = 30_000;
const NEEDS_REVIEW = "status:needs-review";

export const USAGE = `usage: node scripts/gh.mjs <command> [args] [--dry-run]
  status <issue> <status:label>          leave exactly one status:* label
  comment <issue> <file>                 post a file as a comment (≤ 65000 chars)
  pr-open <branch> <body-file> [--title T] [--test-output F]
                                         open a PR into main; body needs "Closes #n"
  wait-ci <pr|sha> [--timeout 15m]       wait for the verify check
  ship <issue> <branch> <body-file> [--title T] [--test-output F] [--timeout 15m]
                                         pr-open + wait-ci + status needs-review
  after-merge <pr>                       ff main, npm run check, remove the PR's
                                         clean worktree + branch, drop needs-review
  open                                   open issues and PRs with labels
--test-output F replaces the body's last fenced block with F's contents.
Token: GITHUB_PERSONAL_ACCESS_TOKEN (never printed). Exit 0 ok, 1 failed, 2 usage.`;

class UsageError extends Error {}
class ActionError extends Error {}

function defaultExec(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    cwd: opts.cwd,
    encoding: "utf8",
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
    maxBuffer: 64 * 1024 * 1024,
  });
  return {
    code: r.status ?? 1,
    stdout: r.stdout ?? "",
    stderr: (r.stderr ?? "") + (r.error ? String(r.error) : ""),
  };
}

const sleepFor = (ms) => new Promise((r) => setTimeout(r, ms));
const issueNumber = (s, what = "issue") => {
  if (!/^\d+$/.test(s ?? "")) throw new UsageError(`${what} must be a number, got "${s ?? ""}"`);
  return Number(s);
};
const short = (sha) => String(sha).slice(0, 7);

/**
 * Run the CLI. Every dependency is injectable so tests run it offline.
 * @returns {Promise<number>} exit code
 */
export async function main(argv, deps = {}) {
  const env = deps.env ?? process.env;
  const out = deps.out ?? ((s) => process.stdout.write(s));
  const err = deps.err ?? ((s) => process.stderr.write(s));
  const exec = deps.exec ?? defaultExec;
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const sleep = deps.sleep ?? sleepFor;
  const now = deps.now ?? Date.now;
  const readText = deps.readFile ?? ((p) => readFile(p, "utf8"));
  const root = deps.root ?? ROOT;
  const token = env.GITHUB_PERSONAL_ACCESS_TOKEN;
  const say = (line) => out(redact(String(line), token) + "\n");
  const warn = (line) => err(redact(String(line), token) + "\n");

  let dryRun = false;
  let repo = "";

  async function api(method, apiPath, body) {
    if (dryRun) {
      const summary = summarizeBody(body);
      say(`DRY ${method} ${apiPath}${summary ? ` ${summary}` : ""}`);
      return dryRunResponse(method, apiPath);
    }
    let res;
    try {
      res = await fetchImpl(API + apiPath, {
        method,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "car-lease-gh-mjs",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (e) {
      throw new ActionError(`${method} ${apiPath}: ${e?.message ?? e}`);
    }
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      const detail = [json?.message, ...(json?.errors ?? []).map((x) => x?.message ?? x?.code)]
        .filter(Boolean)
        .join("; ");
      throw new ActionError(`${method} ${apiPath}: HTTP ${res.status}${detail ? ` ${detail}` : ""}`);
    }
    return json;
  }

  const git = (args, cwd = root) => exec("git", args, { cwd });
  /** Mutating command: printed in dry-run, run otherwise. */
  function mutate(cmd, args, cwd) {
    if (dryRun) {
      say(`DRY ${cmd} ${args.join(" ")}${cwd ? ` (in ${cwd})` : ""}`);
      return { code: 0, stdout: "", stderr: "" };
    }
    return exec(cmd, args, { cwd });
  }
  const isDirty = (cwd) => {
    const r = git(["status", "--porcelain"], cwd);
    // Can't tell: treat as dirty so nothing gets deleted.
    return r.code !== 0 || r.stdout.trim() !== "";
  };
  const isAncestor = (a, b) => git(["merge-base", "--is-ancestor", a, b]).code === 0;

  async function setStatus(issue, label) {
    const known = JSON.parse(await readText(path.join(root, ".github", "labels.json"))).map((l) => l.name);
    const bad = statusLabelError(label, known);
    if (bad) throw new UsageError(bad);
    const current = (await api("GET", `/repos/${repo}/issues/${issue}`)).labels.map((l) => l.name ?? l);
    const plan = statusLabelPlan(current, label);
    if (plan.add) await api("POST", `/repos/${repo}/issues/${issue}/labels`, { labels: [plan.add] });
    for (const r of plan.remove) {
      await api("DELETE", `/repos/${repo}/issues/${issue}/labels/${encodeURIComponent(r)}`);
    }
    const removed = plan.remove.length ? ` (removed ${plan.remove.join(", ")})` : "";
    say(`status #${issue}: ${label}${plan.add ? "" : " already set"}${removed}`);
  }

  async function readBody(file, testOutput) {
    let body = await readText(file);
    if (testOutput) body = replaceLastFence(body, await readText(testOutput));
    return body;
  }

  async function prOpen(branch, body, title) {
    if (branch === DEFAULT_BRANCH) throw new UsageError(`refusing to open a PR from ${DEFAULT_BRANCH}`);
    const problems = bodyProblems(body, { requireCloses: true });
    if (problems.length) throw new ActionError(`pr-open: ${problems.join("; ")}`);
    const issue = closesIssue(body);
    const prTitle = title ?? `${(await api("GET", `/repos/${repo}/issues/${issue}`)).title} (#${issue})`;
    const pr = await api("POST", `/repos/${repo}/pulls`, {
      title: prTitle,
      head: branch,
      base: DEFAULT_BRANCH,
      body,
    });
    say(`pr-open: #${pr.number} ${pr.html_url}`);
    return pr;
  }

  async function waitCi(ref, timeoutMs) {
    let sha;
    if (/^\d{1,6}$/.test(ref)) sha = (await api("GET", `/repos/${repo}/pulls/${ref}`)).head.sha;
    else if (/^[0-9a-f]{7,40}$/i.test(ref)) sha = ref;
    else throw new UsageError(`wait-ci needs a PR number or commit sha, got "${ref}"`);
    const started = now();
    for (;;) {
      const runs = await api("GET", `/repos/${repo}/commits/${sha}/check-runs?check_name=${CHECK_NAME}&per_page=100`);
      const { state, run } = ciState(runs.check_runs ?? []);
      if (state === "pass") {
        say(`wait-ci ${short(sha)}: ${CHECK_NAME} passed ${run.html_url ?? ""}`.trimEnd());
        return;
      }
      if (state === "fail") {
        // For GitHub Actions the check-run id is the job id.
        const job = await api("GET", `/repos/${repo}/actions/jobs/${run.id}`).catch(() => null);
        const step = failingStep(job?.steps);
        throw new ActionError(
          `wait-ci ${short(sha)}: ${CHECK_NAME} ${run.conclusion}` +
            `${step ? ` at step "${step}"` : ""} ${job?.html_url ?? run.html_url ?? ""}`.trimEnd(),
        );
      }
      if (now() - started >= timeoutMs) {
        throw new ActionError(`wait-ci ${short(sha)}: ${CHECK_NAME} still pending after ${timeoutMs / 1000}s`);
      }
      await sleep(POLL_MS);
    }
  }

  async function afterMerge(prNumber) {
    const pr = await api("GET", `/repos/${repo}/pulls/${prNumber}`);
    if (!pr.merged_at) throw new ActionError(`after-merge: #${prNumber} is not merged`);
    const list = parseWorktrees(git(["worktree", "list", "--porcelain"]).stdout);
    const primary = list[0]?.path ?? root;
    const mainWt = worktreeForBranch(list, DEFAULT_BRANCH);

    // The only change ever made to main's working tree: a fast-forward.
    if (mainWt) {
      if (isDirty(mainWt.path)) {
        throw new ActionError(`main: ${mainWt.path} has local changes; not pulling`);
      }
      const r = mutate("git", ["pull", "--ff-only", "origin", DEFAULT_BRANCH], mainWt.path);
      if (r.code !== 0) throw new ActionError(`main: fast-forward failed: ${lastLines(r.stderr || r.stdout, 3)}`);
      say(`main: fast-forwarded in ${mainWt.path}`);
      const c = mutate("npm", ["run", "check"], mainWt.path);
      if (c.code !== 0) throw new ActionError(`check: npm run check failed on main\n${lastLines(c.stdout + c.stderr, 20)}`);
      say("check: npm run check passed on main");
    } else {
      // Not checked out anywhere: update the ref; git refuses a non-ff.
      const r = mutate("git", ["fetch", "origin", `${DEFAULT_BRANCH}:${DEFAULT_BRANCH}`], primary);
      if (r.code !== 0) throw new ActionError(`main: fast-forward failed: ${lastLines(r.stderr || r.stdout, 3)}`);
      say("main: fast-forwarded (not checked out; check skipped)");
    }

    const branch = pr.head.ref;
    const wt = worktreeForBranch(list, branch);
    const tipRun = git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`]);
    const localTip = tipRun.code === 0 ? tipRun.stdout.trim() : null;
    if (!wt && !localTip) {
      say(`cleanup: no local worktree or branch ${branch}`);
    } else {
      const tip = localTip ?? wt.head;
      const tipMerged =
        tip === pr.head.sha || isAncestor(tip, pr.head.sha) || isAncestor(tip, `origin/${DEFAULT_BRANCH}`);
      const decision = cleanupDecision({ branch, worktree: wt, dirty: wt ? isDirty(wt.path) : false, tipMerged });
      if (!decision.ok) throw new ActionError(`cleanup: refused: ${decision.reason}`);
      if (wt) {
        // No --force: git itself refuses a worktree with changes, too.
        const r = mutate("git", ["worktree", "remove", wt.path], primary);
        if (r.code !== 0) throw new ActionError(`worktree: remove failed: ${lastLines(r.stderr, 3)}`);
        say(`worktree: removed ${wt.path}`);
      }
      if (localTip) {
        // -D because a squash merge never makes the branch an ancestor of
        // main; cleanupDecision already checked every commit is in the PR.
        const r = mutate("git", ["branch", "-D", branch], primary);
        if (r.code !== 0) throw new ActionError(`branch: delete failed: ${lastLines(r.stderr, 3)}`);
        say(`branch: deleted ${branch}`);
      }
    }

    const issue = closesIssue(pr.body ?? "");
    if (issue === null) {
      say("issue: PR body has no Closes #n; labels unchanged");
      return;
    }
    const data = await api("GET", `/repos/${repo}/issues/${issue}`);
    const names = (data.labels ?? []).map((l) => l.name ?? l);
    if (data.state !== "closed") say(`issue #${issue}: still open; labels unchanged`);
    else if (names.includes(NEEDS_REVIEW)) {
      await api("DELETE", `/repos/${repo}/issues/${issue}/labels/${encodeURIComponent(NEEDS_REVIEW)}`);
      say(`issue #${issue}: removed ${NEEDS_REVIEW}`);
    } else say(`issue #${issue}: closed, no leftover ${NEEDS_REVIEW}`);
  }

  try {
    let parsed;
    try {
      parsed = parseArgs({
        args: argv,
        allowPositionals: true,
        strict: true,
        options: {
          "dry-run": { type: "boolean", default: false },
          help: { type: "boolean", short: "h", default: false },
          title: { type: "string" },
          "test-output": { type: "string" },
          timeout: { type: "string", default: "15m" },
        },
      });
    } catch (e) {
      throw new UsageError(e.message);
    }
    const { values, positionals } = parsed;
    if (values.help) {
      out(USAGE + "\n");
      return 0;
    }
    dryRun = values["dry-run"];
    const [cmd, ...args] = positionals;
    const arity = { status: 2, comment: 2, "pr-open": 2, "wait-ci": 1, ship: 3, "after-merge": 1, open: 0 };
    if (!cmd) throw new UsageError("missing command");
    if (!(cmd in arity)) throw new UsageError(`unknown command "${cmd}"`);
    if (args.length !== arity[cmd]) throw new UsageError(`${cmd} takes ${arity[cmd]} argument(s), got ${args.length}`);
    const timeoutMs = parseDuration(values.timeout);
    if (timeoutMs === null) throw new UsageError(`bad --timeout "${values.timeout}" (e.g. 15m, 90s)`);
    if (!dryRun && !token) throw new UsageError("GITHUB_PERSONAL_ACCESS_TOKEN is not set");
    const remote = git(["remote", "get-url", "origin"]);
    repo = repoFromRemote(remote.code === 0 ? remote.stdout : undefined);

    switch (cmd) {
      case "status":
        await setStatus(issueNumber(args[0]), args[1]);
        break;
      case "comment": {
        const issue = issueNumber(args[0]);
        const body = await readText(args[1]);
        const problems = bodyProblems(body);
        if (problems.length) throw new ActionError(`comment: ${problems.join("; ")}`);
        const c = await api("POST", `/repos/${repo}/issues/${issue}/comments`, { body });
        say(`comment #${issue}: ${c.html_url}`);
        break;
      }
      case "pr-open":
        await prOpen(args[0], await readBody(args[1], values["test-output"]), values.title);
        break;
      case "wait-ci":
        await waitCi(args[0], timeoutMs);
        break;
      case "ship": {
        const issue = issueNumber(args[0]);
        const body = await readBody(args[2], values["test-output"]);
        const closes = closesIssue(body);
        if (closes !== issue) throw new UsageError(`body closes #${closes ?? "?"}, not #${issue}`);
        const pr = await prOpen(args[1], body, values.title);
        await waitCi(pr.head.sha, timeoutMs);
        await setStatus(issue, NEEDS_REVIEW);
        break;
      }
      case "after-merge":
        await afterMerge(issueNumber(args[0], "PR"));
        break;
      case "open": {
        const items = await api("GET", `/repos/${repo}/issues?state=open&per_page=100`);
        say(openTable(items));
        if (items.length === 100) say("(first 100 only)");
        break;
      }
    }
    return 0;
  } catch (e) {
    if (e instanceof UsageError) {
      warn(`gh: ${e.message}`);
      warn("run with --help for usage");
      return 2;
    }
    warn(e instanceof ActionError ? e.message : `gh: ${e?.message ?? e}`);
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
