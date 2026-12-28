// IO-layer tests for scripts/gh.mjs (#49): main() with a fake fetch and a
// fake git, plus the real CLI in --dry-run with a sentinel token. Nothing
// here touches the network or a real worktree. Decision logic is covered in
// src/domain/gh.test.ts.
import { spawnSync } from "node:child_process";

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { main } from "./gh.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = path.join(ROOT, "scripts", "gh.mjs");
const SENTINEL = "SENTINEL_x9_not_a_real_token";
const REPO = "RandoRos/car-lease";

const scratch = mkdtempSync(path.join(tmpdir(), "gh-test-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));
const file = (name, text) => {
  const p = path.join(scratch, name);
  writeFileSync(p, text);
  return p;
};
const PLAN = file("plan.md", "## Plan\nscope, files, tests, risks\n");
const BODY = file("body.md", "Closes #49\n\nSummary\n\n```\nold output\n```\n");
const NO_CLOSES = file("noclose.md", "Summary only\n");
const HUGE = file("huge.md", "x".repeat(65_001));
const TEST_OUT = file("test.txt", "Tests  309 passed (309)\n");

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Fake fetch: `routes` maps "METHOD /path" to a body or (call) => Response. */
function fakeFetch(routes) {
  const calls = [];
  const fetch = async (url, init) => {
    const p = url.replace("https://api.github.com", "");
    const call = { method: init.method, path: p, headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(call);
    const route = routes[`${init.method} ${p}`];
    if (route === undefined) return json(404, { message: `no fake route for ${init.method} ${p}` });
    return typeof route === "function" ? route(call) : json(200, route);
  };
  return { fetch, calls };
}

/** Fake exec for git/npm: `handler(cmd, args, cwd)` returns a partial result. */
function fakeExec(handler) {
  const calls = [];
  const exec = (cmd, args, opts = {}) => {
    calls.push({ cmd, args, cwd: opts.cwd });
    if (cmd === "git" && args.join(" ") === "remote get-url origin") {
      return { code: 0, stdout: `https://github.com/${REPO}.git\n`, stderr: "" };
    }
    return { code: 0, stdout: "", stderr: "", ...(handler?.(cmd, args, opts.cwd) ?? {}) };
  };
  return { exec, calls };
}

async function run(argv, { routes = {}, exec, token = SENTINEL, sleep } = {}) {
  const f = fakeFetch(routes);
  const x = exec ?? fakeExec();
  let stdout = "";
  let stderr = "";
  const code = await main(argv, {
    env: token === null ? {} : { GITHUB_PERSONAL_ACCESS_TOKEN: token },
    fetch: f.fetch,
    exec: x.exec,
    out: (s) => (stdout += s),
    err: (s) => (stderr += s),
    sleep: sleep ?? (async () => {}),
    root: ROOT,
  });
  return { code, stdout, stderr, calls: f.calls, execCalls: x.calls };
}

describe("status", () => {
  it("adds the target, removes other status:* labels, sends the token only as a header", async () => {
    const r = await run(["status", "49", "status:needs-review"], {
      routes: {
        [`GET /repos/${REPO}/issues/49`]: { labels: [{ name: "size:small" }, { name: "status:in-progress" }] },
        [`POST /repos/${REPO}/issues/49/labels`]: [],
        [`DELETE /repos/${REPO}/issues/49/labels/status%3Ain-progress`]: [],
      },
    });
    expect(r.code).toBe(0);
    expect(r.calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      `GET /repos/${REPO}/issues/49`,
      `POST /repos/${REPO}/issues/49/labels`,
      `DELETE /repos/${REPO}/issues/49/labels/status%3Ain-progress`,
    ]);
    expect(r.calls[1].body).toEqual({ labels: ["status:needs-review"] });
    expect(r.calls[0].headers.Authorization).toBe(`Bearer ${SENTINEL}`);
    expect(r.stdout).toBe("status #49: status:needs-review (removed status:in-progress)\n");
    expect(r.stdout + r.stderr).not.toContain(SENTINEL);
  });
  it("rejects an unknown status label as usage, before any API call", async () => {
    const r = await run(["status", "49", "status:needs-reveiw"]);
    expect(r.code).toBe(2);
    expect(r.calls).toEqual([]);
  });
  it("needs the token outside --dry-run", async () => {
    const r = await run(["status", "49", "status:blocked"], { token: null });
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("GITHUB_PERSONAL_ACCESS_TOKEN is not set");
  });
});

describe("comment and pr-open body checks", () => {
  it("refuses a comment over 65 000 chars without calling the API", async () => {
    const r = await run(["comment", "49", HUGE]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("65001 chars");
    expect(r.calls).toEqual([]);
  });
  it("posts a comment and prints one line", async () => {
    const r = await run(["comment", "49", PLAN], {
      routes: { [`POST /repos/${REPO}/issues/49/comments`]: { html_url: "https://github.com/x#c1" } },
    });
    expect(r.code).toBe(0);
    expect(r.calls[0].body).toEqual({ body: readFileSync(PLAN, "utf8") });
    expect(r.stdout).toBe("comment #49: https://github.com/x#c1\n");
  });
  it('refuses a PR body without "Closes #n"', async () => {
    const r = await run(["pr-open", "feat/49-x", NO_CLOSES]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('no "Closes #<n>"');
    expect(r.calls).toEqual([]);
  });
  it("puts fresh test output in the last fenced block and titles the PR after the issue", async () => {
    const r = await run(["pr-open", "feat/49-x", BODY, "--test-output", TEST_OUT], {
      routes: {
        [`GET /repos/${REPO}/issues/49`]: { title: "Ops tooling" },
        [`POST /repos/${REPO}/pulls`]: { number: 50, html_url: "https://github.com/pr/50", head: { sha: "a".repeat(40) } },
      },
    });
    expect(r.code).toBe(0);
    expect(r.calls[1].body).toEqual({
      title: "Ops tooling (#49)",
      head: "feat/49-x",
      base: "main",
      body: "Closes #49\n\nSummary\n\n```\nTests  309 passed (309)\n```\n",
    });
    expect(r.stdout).toBe("pr-open: #50 https://github.com/pr/50\n");
  });
  it("refuses to open a PR from main", async () => {
    expect((await run(["pr-open", "main", BODY])).code).toBe(2);
  });
  it("ship refuses a body that closes a different issue", async () => {
    const r = await run(["ship", "48", "feat/49-x", BODY]);
    expect(r.code).toBe(2);
    expect(r.calls).toEqual([]);
  });
});

describe("wait-ci", () => {
  const sha = "b".repeat(40);
  const runsPath = `GET /repos/${REPO}/commits/${sha}/check-runs?check_name=verify&per_page=100`;
  it("polls while pending, then reports the failing step and job URL (exit 1)", async () => {
    let polls = 0;
    const r = await run(["wait-ci", "50"], {
      routes: {
        [`GET /repos/${REPO}/pulls/50`]: { head: { sha } },
        [runsPath]: () =>
          json(200, {
            check_runs: [
              polls++ === 0
                ? { id: 7, name: "verify", status: "in_progress", conclusion: null }
                : { id: 7, name: "verify", status: "completed", conclusion: "failure", html_url: "https://run/7" },
            ],
          }),
        [`GET /repos/${REPO}/actions/jobs/7`]: {
          html_url: "https://job/7",
          steps: [
            { name: "Run npm ci", conclusion: "success" },
            { name: "Run npm test", conclusion: "failure" },
          ],
        },
      },
    });
    expect(r.code).toBe(1);
    expect(polls).toBe(2);
    expect(r.stderr).toBe(`wait-ci bbbbbbb: verify failure at step "Run npm test" https://job/7\n`);
  });
  it("times out as a failure", async () => {
    let t = 0;
    const f = fakeFetch({ [runsPath]: { check_runs: [] } });
    let stderr = "";
    const code = await main(["wait-ci", sha, "--timeout", "30s"], {
      env: { GITHUB_PERSONAL_ACCESS_TOKEN: SENTINEL },
      fetch: f.fetch,
      exec: fakeExec().exec,
      out: () => {},
      err: (s) => (stderr += s),
      sleep: async (ms) => void (t += ms),
      now: () => t,
      root: ROOT,
    });
    expect(code).toBe(1);
    expect(stderr).toContain("still pending after 30s");
  });
  it("passes on a green verify", async () => {
    const r = await run(["wait-ci", sha], {
      routes: { [runsPath]: { check_runs: [{ id: 1, name: "verify", status: "completed", conclusion: "success", html_url: "https://run/1" }] } },
    });
    expect(r.code).toBe(0);
    expect(r.stdout).toBe("wait-ci bbbbbbb: verify passed https://run/1\n");
  });
});

describe("after-merge", () => {
  const PRIMARY = "/dev/car-lease";
  const WT = "/dev/car-lease-wt/49";
  const BRANCH = "feat/49-x";
  const HEAD = "c".repeat(40);
  const porcelain = `worktree ${PRIMARY}\nHEAD ${"1".repeat(40)}\nbranch refs/heads/main\n\nworktree ${WT}\nHEAD ${HEAD}\nbranch refs/heads/${BRANCH}\n`;
  const pr = { merged_at: "2026-01-01T00:00:00Z", body: "Closes #49", head: { ref: BRANCH, sha: HEAD } };
  const routes = {
    [`GET /repos/${REPO}/pulls/50`]: pr,
    [`GET /repos/${REPO}/issues/49`]: { state: "closed", labels: [{ name: "status:needs-review" }] },
    [`DELETE /repos/${REPO}/issues/49/labels/status%3Aneeds-review`]: [],
  };
  const git = ({ dirty = [], tip = HEAD, checkFails = false } = {}) =>
    fakeExec((cmd, args, cwd) => {
      const a = args.join(" ");
      if (cmd === "npm") return checkFails ? { code: 1, stdout: "FAIL tax.test.ts\n" } : {};
      if (a === "worktree list --porcelain") return { stdout: porcelain };
      if (a === "status --porcelain") return { stdout: dirty.includes(cwd) ? " M src/x.ts\n" : "" };
      if (a.startsWith("rev-parse --verify --quiet")) {
        return a.endsWith(`refs/heads/${BRANCH}`) ? { stdout: `${tip}\n` } : { code: 1 };
      }
      if (a.startsWith("merge-base --is-ancestor")) return { code: 1 };
      return {};
    });
  const mutations = (calls) =>
    calls
      .filter((c) => c.cmd === "npm" || ["pull", "fetch", "worktree remove", "branch -D"].some((m) => c.args.join(" ").startsWith(m)))
      .map((c) => `${c.cmd} ${c.args.join(" ")} @${c.cwd}`);

  it("fast-forwards main, checks, removes the clean merged worktree and branch, drops needs-review", async () => {
    const x = git();
    const r = await run(["after-merge", "50"], { routes, exec: x });
    expect(r.code).toBe(0);
    expect(mutations(r.execCalls)).toEqual([
      `git pull --ff-only origin main @${PRIMARY}`,
      `npm run check @${PRIMARY}`,
      `git worktree remove ${WT} @${PRIMARY}`,
      `git branch -D ${BRANCH} @${PRIMARY}`,
    ]);
    expect(r.stdout.trim().split("\n")).toEqual([
      `main: fast-forwarded in ${PRIMARY}`,
      "check: npm run check passed on main",
      `worktree: removed ${WT}`,
      `branch: deleted ${BRANCH}`,
      "issue #49: removed status:needs-review",
    ]);
  });
  it("refuses to delete a worktree with uncommitted changes", async () => {
    const r = await run(["after-merge", "50"], { routes, exec: git({ dirty: [WT] }) });
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("uncommitted changes");
    expect(mutations(r.execCalls).filter((m) => /worktree remove|branch -D/.test(m))).toEqual([]);
  });
  it("refuses to delete a branch with commits that are not in the merged PR", async () => {
    const r = await run(["after-merge", "50"], { routes, exec: git({ tip: "d".repeat(40) }) });
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("not in the merged PR");
    expect(mutations(r.execCalls).filter((m) => /worktree remove|branch -D/.test(m))).toEqual([]);
  });
  it("does not pull into a main worktree with local changes", async () => {
    const r = await run(["after-merge", "50"], { routes, exec: git({ dirty: [PRIMARY] }) });
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("has local changes; not pulling");
    expect(mutations(r.execCalls)).toEqual([]);
  });
  it("stops when npm run check fails on main, before any cleanup", async () => {
    const r = await run(["after-merge", "50"], { routes, exec: git({ checkFails: true }) });
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("npm run check failed on main");
    expect(mutations(r.execCalls)).toHaveLength(2);
  });
  it("refuses an unmerged PR without touching git", async () => {
    const x = git();
    const r = await run(["after-merge", "50"], {
      routes: { [`GET /repos/${REPO}/pulls/50`]: { ...pr, merged_at: null } },
      exec: x,
    });
    expect(r.code).toBe(1);
    expect(mutations(r.execCalls)).toEqual([]);
  });
  it("in --dry-run prints the mutating commands without running them or the network", async () => {
    const x = git();
    const r = await run(["after-merge", "50", "--dry-run"], { routes: {}, exec: x });
    expect(r.code).toBe(0);
    expect(r.calls).toEqual([]);
    expect(mutations(r.execCalls)).toEqual([]);
    expect(r.stdout).toContain(`DRY GET /repos/${REPO}/pulls/50`);
    expect(r.stdout).toContain(`DRY git pull --ff-only origin main (in ${PRIMARY})`);
    expect(r.stdout).toContain(`DRY npm run check (in ${PRIMARY})`);
    expect(r.stdout + r.stderr).not.toContain(SENTINEL);
  });
});

describe("token never printed", () => {
  it("masks the token even when an error message echoes it", async () => {
    const r = await run(["status", "49", "status:blocked"], {
      routes: { [`GET /repos/${REPO}/issues/49`]: (call) => json(401, { message: `bad ${call.headers.Authorization}` }) },
    });
    expect(r.code).toBe(1);
    expect(r.stderr).toBe(`GET /repos/${REPO}/issues/49: HTTP 401 bad Bearer ***\n`);
  });
  it("masks it in a thrown network error", async () => {
    let stderr = "";
    const code = await main(["open"], {
      env: { GITHUB_PERSONAL_ACCESS_TOKEN: SENTINEL },
      fetch: async () => {
        throw new Error(`connect failed with ${SENTINEL}`);
      },
      exec: fakeExec().exec,
      out: () => {},
      err: (s) => (stderr += s),
      root: ROOT,
    });
    expect(code).toBe(1);
    expect(stderr).not.toContain(SENTINEL);
  });

  // The real CLI as a child process with a sentinel token in its env. Every
  // command except after-merge, which reads the primary worktree's git
  // state and is covered in-process above.
  const commands = [
    ["status", "49", "status:needs-review"],
    ["comment", "49", PLAN],
    ["pr-open", "feat/49-x", BODY, "--test-output", TEST_OUT, "--title", "T"],
    ["wait-ci", "50"],
    ["ship", "49", "feat/49-x", BODY],
    ["open"],
  ];
  it.each(commands)("dry-run %s exits 0, prints DRY calls, never the token", (...argv) => {
    const r = spawnSync(process.execPath, ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", SCRIPT, ...argv, "--dry-run"], {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, GITHUB_PERSONAL_ACCESS_TOKEN: SENTINEL },
    });
    expect(r.stderr).toBe("");
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^DRY (GET|POST|DELETE) \/repos\//m);
    expect(r.stdout + r.stderr).not.toContain(SENTINEL);
  });
});

describe("merge gate", () => {
  it("has no merge call in the script", () => {
    const src = readFileSync(SCRIPT, "utf8");
    expect(src).not.toMatch(/\/merge\b|merge_pull|"PUT"/);
  });
});
