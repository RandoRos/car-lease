// Pure decision logic behind scripts/gh.mjs (#49), the dev-only GitHub CLI
// for routine chores (labels, comments, PRs, CI wait, post-merge cleanup).
// The script does the IO (fetch, git, npm, files); everything here is
// deterministic so it can be unit-tested without the network.
//
// There is deliberately no merge helper: only the owner merges (AGENTS.md).

export const STATUS_PREFIX = "status:";
/** GitHub rejects issue/PR bodies over 65 536 chars; stay under with margin. */
export const MAX_BODY_CHARS = 65_000;
/** The required check in the `main` ruleset (job name in ci.yml). */
export const CHECK_NAME = "verify";
export const FALLBACK_REPO = "RandoRos/car-lease";
export const DEFAULT_BRANCH = "main";

// ---------------------------------------------------------------- labels

export interface LabelPlan {
  /** Labels to remove (other `status:*` labels). */
  remove: string[];
  /** Label to add, or null when it is already present. */
  add: string | null;
}

/** Usage error for a label that isn't a known `status:*` label, else null. A
 * typo would otherwise create a new label on GitHub. */
export function statusLabelError(label: string, known: readonly string[]): string | null {
  if (!label.startsWith(STATUS_PREFIX)) return `"${label}" is not a ${STATUS_PREFIX}* label`;
  if (!known.includes(label)) {
    const statuses = known.filter((k) => k.startsWith(STATUS_PREFIX));
    return `unknown label "${label}" (known: ${statuses.join(", ")})`;
  }
  return null;
}

/** Calls that leave `target` as the only `status:*` label; other labels
 * (size:*, …) are untouched. */
export function statusLabelPlan(current: readonly string[], target: string): LabelPlan {
  return {
    remove: current.filter((l) => l.startsWith(STATUS_PREFIX) && l !== target),
    add: current.includes(target) ? null : target,
  };
}

export function applyLabelPlan(current: readonly string[], plan: LabelPlan): string[] {
  const kept = current.filter((l) => !plan.remove.includes(l));
  return plan.add ? [...kept, plan.add] : kept;
}

// ----------------------------------------------------------------- bodies

/** Issue number from the first "Closes #n" (case-insensitive), else null. */
export function closesIssue(body: string): number | null {
  const m = /\bcloses\s+#(\d+)\b/i.exec(body);
  return m ? Number(m[1]) : null;
}

/** Reasons a comment or PR body must not be posted; empty when it is fine. */
export function bodyProblems(
  body: string,
  opts: { requireCloses?: boolean; max?: number } = {},
): string[] {
  const max = opts.max ?? MAX_BODY_CHARS;
  const problems: string[] = [];
  if (body.trim() === "") problems.push("body is empty");
  if (body.length > max) problems.push(`body is ${body.length} chars (limit ${max})`);
  if (opts.requireCloses && closesIssue(body) === null) {
    problems.push('body has no "Closes #<n>"');
  }
  return problems;
}

function fenceFor(content: string): string {
  const longest = Math.max(0, ...[...content.matchAll(/`{3,}/g)].map((m) => m[0].length));
  return "`".repeat(Math.max(3, longest + 1));
}

/** Replace the last fenced code block of a PR body with fresh test output,
 * so a body written before the final run carries the final output. Appends a
 * block when there is none. The fence grows past any backtick run in the
 * output so the output can't close it early. */
export function replaceLastFence(body: string, output: string): string {
  const text = output.replace(/\s+$/, "");
  const fence = fenceFor(text);
  const block = `${fence}\n${text}\n${fence}`;
  // Opening fence (optionally with an info string) through its matching
  // closing fence of the same length or longer.
  const re = /^(`{3,})[^\n`]*\n[\s\S]*?^\1`*[ \t]*$/gm;
  let last: RegExpExecArray | null = null;
  for (let m = re.exec(body); m; m = re.exec(body)) last = m;
  if (!last) return `${body.replace(/\s+$/, "")}\n\n${block}\n`;
  return body.slice(0, last.index) + block + body.slice(last.index + last[0].length);
}

// ----------------------------------------------------------- dry run / logs

/** One-line summary of a request body for `--dry-run`: long strings become
 * their length so a PR body doesn't flood the output. */
export function summarizeBody(body: unknown): string {
  if (body === undefined || body === null) return "";
  if (typeof body !== "object") return String(body);
  const parts = Object.entries(body as Record<string, unknown>).map(([k, v]) => {
    if (typeof v === "string") return `${k}: ${v.length > 60 ? `<${v.length} chars>` : JSON.stringify(v)}`;
    return `${k}: ${JSON.stringify(v)}`;
  });
  return `{${parts.join(", ")}}`;
}

/** Last line of defence: every line gh.mjs prints passes through this, so
 * even an error message that echoed the token would print it masked. */
export function redact(text: string, secret: string | undefined): string {
  if (!secret || secret.length < 4) return text;
  return text.split(secret).join("***");
}

/** Placeholder responses for `--dry-run`, which never touches the network:
 * just enough shape for the next step to run and print its own call. */
export function dryRunResponse(method: string, path: string): unknown {
  const pr = /\/pulls\/(\d+)$/.exec(path);
  if (method === "GET" && pr) {
    return {
      number: Number(pr[1]),
      merged_at: "(dry-run)",
      html_url: `(dry-run pull ${pr[1]})`,
      body: "(dry-run)",
      head: { ref: "(dry-run)", sha: "0".repeat(40) },
    };
  }
  if (method === "POST" && path.endsWith("/pulls")) {
    return { number: 0, html_url: "(dry-run)", head: { sha: "0".repeat(40) } };
  }
  if (path.includes("/check-runs")) {
    return {
      check_runs: [{ id: 0, name: CHECK_NAME, status: "completed", conclusion: "success", html_url: "(dry-run)" }],
    };
  }
  if (method === "GET" && /\/issues\/\d+$/.test(path)) {
    return { title: "(dry-run)", state: "open", labels: [] };
  }
  if (method === "GET" && path.includes("/issues?")) return [];
  if (method === "POST" && path.endsWith("/comments")) return { html_url: "(dry-run)" };
  return {};
}

/** owner/repo from `git remote get-url origin` (https or ssh form). */
export function repoFromRemote(url: string | undefined): string {
  const m = /github\.com[:/]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/.exec((url ?? "").trim());
  return m ? `${m[1]}/${m[2]}` : FALLBACK_REPO;
}

/** "15m", "90s", "1h" or plain seconds → ms; null when unparseable. */
export function parseDuration(text: string): number | null {
  const m = /^(\d+)(s|m|h)?$/.exec(text.trim());
  if (!m) return null;
  const unit = { s: 1_000, m: 60_000, h: 3_600_000 }[(m[2] ?? "s") as "s" | "m" | "h"];
  return Number(m[1]) * unit;
}

// --------------------------------------------------------------------- CI

export interface CheckRun {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  html_url?: string;
  started_at?: string | null;
}

export type CiState = "pass" | "fail" | "pending";

// Conclusions the ruleset accepts for a required check.
const PASSING = new Set(["success", "neutral", "skipped"]);

/** Interpret a commit's check runs for the required check. A re-run creates
 * a new check run with the same name, so the newest one decides. No run yet
 * (CI not started) is pending, not a failure. */
export function ciState(
  runs: readonly CheckRun[],
  name: string = CHECK_NAME,
): { state: CiState; run?: CheckRun } {
  const named = runs.filter((r) => r.name === name);
  if (named.length === 0) return { state: "pending" };
  const run = named.reduce((a, b) =>
    (b.started_at ?? "") > (a.started_at ?? "") || ((b.started_at ?? "") === (a.started_at ?? "") && b.id > a.id)
      ? b
      : a,
  );
  if (run.status !== "completed") return { state: "pending", run };
  return { state: PASSING.has(run.conclusion ?? "") ? "pass" : "fail", run };
}

/** Name of the first failed step of an Actions job, else null. */
export function failingStep(
  steps: readonly { name: string; conclusion: string | null }[] | undefined,
): string | null {
  const bad = (steps ?? []).find(
    (s) => s.conclusion !== null && !PASSING.has(s.conclusion),
  );
  return bad ? bad.name : null;
}

// -------------------------------------------------------------- worktrees

export interface Worktree {
  path: string;
  head: string | null;
  /** Short branch name, null when detached. */
  branch: string | null;
  /** The first entry of `git worktree list`: the primary checkout. */
  primary: boolean;
}

/** Parse `git worktree list --porcelain`. */
export function parseWorktrees(porcelain: string): Worktree[] {
  const out: Worktree[] = [];
  for (const block of porcelain.split(/\n\s*\n/)) {
    let path: string | null = null;
    let head: string | null = null;
    let branch: string | null = null;
    for (const line of block.split("\n")) {
      if (line.startsWith("worktree ")) path = line.slice("worktree ".length);
      else if (line.startsWith("HEAD ")) head = line.slice("HEAD ".length);
      else if (line.startsWith("branch ")) branch = line.slice("branch ".length).replace(/^refs\/heads\//, "");
    }
    if (path !== null) out.push({ path, head, branch, primary: out.length === 0 });
  }
  return out;
}

export function worktreeForBranch(list: readonly Worktree[], branch: string): Worktree | undefined {
  return list.find((w) => w.branch === branch);
}

/** Whether after-merge may delete a merged PR's worktree and local branch.
 * `tipMerged`: the local branch tip is the PR head, or an ancestor of it or
 * of origin/main (squash merges leave the commits off main, so "is it in
 * main" alone would refuse every squash-merged branch). */
export function cleanupDecision(input: {
  branch: string;
  worktree?: Worktree;
  dirty: boolean;
  tipMerged: boolean;
}): { ok: true } | { ok: false; reason: string } {
  const { branch, worktree, dirty, tipMerged } = input;
  if (branch === DEFAULT_BRANCH) return { ok: false, reason: `refusing to delete ${DEFAULT_BRANCH}` };
  if (worktree?.primary) return { ok: false, reason: `${branch} is checked out in the primary worktree` };
  if (dirty) return { ok: false, reason: `${worktree?.path ?? branch} has uncommitted changes` };
  if (!tipMerged) return { ok: false, reason: `${branch} has commits that are not in the merged PR` };
  return { ok: true };
}

// ------------------------------------------------------------------- open

export interface IssueItem {
  number: number;
  title: string;
  labels: readonly ({ name: string } | string)[];
  pull_request?: unknown;
}

/** Open issues and PRs (GitHub's issues endpoint returns both) as one table. */
export function openTable(items: readonly IssueItem[]): string {
  if (items.length === 0) return "no open issues or PRs";
  const rows = [...items]
    .sort((a, b) => a.number - b.number)
    .map((i) => [
      `#${i.number}`,
      i.pull_request ? "pr" : "issue",
      i.labels.map((l) => (typeof l === "string" ? l : l.name)).join(",") || "-",
      i.title,
    ]);
  const widths = [0, 1, 2].map((c) => Math.max(...rows.map((r) => r[c].length)));
  return rows
    .map((r) => r.map((cell, c) => (c < 3 ? cell.padEnd(widths[c]) : cell)).join("  "))
    .join("\n");
}
