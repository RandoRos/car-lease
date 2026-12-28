import { describe, expect, it } from "vitest";
import labelsJson from "../../.github/labels.json";
import {
  applyLabelPlan,
  bodyProblems,
  ciState,
  cleanupDecision,
  closesIssue,
  dryRunResponse,
  failingStep,
  MAX_BODY_CHARS,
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
  type CheckRun,
} from "./gh.ts";

const known = labelsJson.map((l) => l.name);
const statusCount = (labels: string[]) => labels.filter((l) => l.startsWith("status:")).length;

describe("status label swap", () => {
  it("leaves exactly one status:* label and keeps the others", () => {
    const current = ["size:small", "status:approved", "status:in-progress"];
    const plan = statusLabelPlan(current, "status:needs-review");
    expect(plan).toEqual({ remove: ["status:approved", "status:in-progress"], add: "status:needs-review" });
    const after = applyLabelPlan(current, plan);
    expect(after).toEqual(["size:small", "status:needs-review"]);
    expect(statusCount(after)).toBe(1);
  });
  it("adds nothing when the target is already there, but still drops the others", () => {
    const current = ["status:needs-review", "status:in-progress"];
    const plan = statusLabelPlan(current, "status:needs-review");
    expect(plan).toEqual({ remove: ["status:in-progress"], add: null });
    expect(applyLabelPlan(current, plan)).toEqual(["status:needs-review"]);
  });
  it("adds the label to an issue without any status", () => {
    const after = applyLabelPlan(["size:large"], statusLabelPlan(["size:large"], "status:blocked"));
    expect(statusCount(after)).toBe(1);
  });
  it("has a no-op plan when the target is the only status", () => {
    expect(statusLabelPlan(["status:blocked"], "status:blocked")).toEqual({ remove: [], add: null });
  });
  it("rejects non-status and unknown labels from .github/labels.json", () => {
    expect(statusLabelError("status:in-progress", known)).toBeNull();
    expect(statusLabelError("size:small", known)).toMatch(/not a status:\* label/);
    expect(statusLabelError("status:needs-reveiw", known)).toMatch(/unknown label/);
  });
});

describe("bodies", () => {
  it('finds "Closes #n" case-insensitively', () => {
    expect(closesIssue("Summary\n\nCloses #49")).toBe(49);
    expect(closesIssue("closes   #7.")).toBe(7);
    expect(closesIssue("Refs #49")).toBeNull();
    expect(closesIssue("Closes#49")).toBeNull();
  });
  it('rejects a PR body without "Closes #n"', () => {
    expect(bodyProblems("Summary only", { requireCloses: true })).toEqual(['body has no "Closes #<n>"']);
    expect(bodyProblems("Closes #49\n", { requireCloses: true })).toEqual([]);
    // Comments don't need it.
    expect(bodyProblems("A plan")).toEqual([]);
  });
  it("rejects a body over the 65 000-char limit and accepts one at it", () => {
    expect(MAX_BODY_CHARS).toBe(65_000);
    expect(bodyProblems("x".repeat(65_000))).toEqual([]);
    expect(bodyProblems("x".repeat(65_001))).toEqual(["body is 65001 chars (limit 65000)"]);
  });
  it("rejects an empty body", () => {
    expect(bodyProblems("  \n")).toEqual(["body is empty"]);
  });
});

describe("replaceLastFence", () => {
  it("replaces only the last fenced block", () => {
    const body = "Closes #1\n\n```ts\nconst a = 1;\n```\n\n## Tests\n```\nold output\n```\n\nNot verified: x\n";
    expect(replaceLastFence(body, "new output\n")).toBe(
      "Closes #1\n\n```ts\nconst a = 1;\n```\n\n## Tests\n```\nnew output\n```\n\nNot verified: x\n",
    );
  });
  it("appends a block when the body has none", () => {
    expect(replaceLastFence("Closes #1\n", "out")).toBe("Closes #1\n\n```\nout\n```\n");
  });
  it("lengthens the fence when the output contains backticks", () => {
    expect(replaceLastFence("```\nold\n```", "a ``` b")).toBe("````\na ``` b\n````");
  });
});

describe("dry-run and logging helpers", () => {
  it("summarises long strings by length", () => {
    expect(summarizeBody({ labels: ["status:blocked"] })).toBe('{labels: ["status:blocked"]}');
    expect(summarizeBody({ title: "T", body: "x".repeat(100) })).toBe('{title: "T", body: <100 chars>}');
    expect(summarizeBody(undefined)).toBe("");
  });
  it("masks the secret wherever it appears", () => {
    expect(redact("Bearer SECRET_123 and SECRET_123", "SECRET_123")).toBe("Bearer *** and ***");
    expect(redact("unchanged", undefined)).toBe("unchanged");
  });
  it("stubs a merged PR and a green verify so dry-run flows reach their last step", () => {
    expect(dryRunResponse("GET", "/repos/o/r/pulls/5")).toMatchObject({ number: 5, merged_at: "(dry-run)" });
    const runs = (dryRunResponse("GET", "/repos/o/r/commits/abc/check-runs?check_name=verify") as {
      check_runs: CheckRun[];
    }).check_runs;
    expect(ciState(runs).state).toBe("pass");
  });
  it("reads owner/repo from https and ssh remotes, else falls back", () => {
    expect(repoFromRemote("https://github.com/RandoRos/car-lease.git\n")).toBe("RandoRos/car-lease");
    expect(repoFromRemote("git@github.com:someone/other-repo.git")).toBe("someone/other-repo");
    expect(repoFromRemote("https://github.com/a/b")).toBe("a/b");
    expect(repoFromRemote(undefined)).toBe("RandoRos/car-lease");
    expect(repoFromRemote("/local/path")).toBe("RandoRos/car-lease");
  });
  it("parses durations", () => {
    expect(parseDuration("15m")).toBe(900_000);
    expect(parseDuration("90s")).toBe(90_000);
    expect(parseDuration("1h")).toBe(3_600_000);
    expect(parseDuration("30")).toBe(30_000);
    expect(parseDuration("soon")).toBeNull();
  });
});

describe("check-run interpretation", () => {
  const run = (o: Partial<CheckRun>): CheckRun => ({
    id: 1,
    name: "verify",
    status: "completed",
    conclusion: "success",
    ...o,
  });
  it("maps check-run states to pass / fail / pending", () => {
    expect(ciState([run({})]).state).toBe("pass");
    expect(ciState([run({ conclusion: "skipped" })]).state).toBe("pass");
    expect(ciState([run({ conclusion: "failure" })]).state).toBe("fail");
    expect(ciState([run({ conclusion: "cancelled" })]).state).toBe("fail");
    expect(ciState([run({ conclusion: "timed_out" })]).state).toBe("fail");
    expect(ciState([run({ status: "queued", conclusion: null })]).state).toBe("pending");
    expect(ciState([run({ status: "in_progress", conclusion: null })]).state).toBe("pending");
  });
  it("is pending when verify hasn't started, ignoring other checks", () => {
    expect(ciState([]).state).toBe("pending");
    expect(ciState([run({ name: "Vercel", conclusion: "failure" })]).state).toBe("pending");
  });
  it("uses the newest verify run (a re-run after a failure)", () => {
    const runs = [
      run({ id: 1, conclusion: "failure", started_at: "2026-01-01T10:00:00Z" }),
      run({ id: 2, conclusion: "success", started_at: "2026-01-01T11:00:00Z" }),
    ];
    expect(ciState(runs)).toMatchObject({ state: "pass", run: { id: 2 } });
    expect(ciState([...runs].reverse())).toMatchObject({ state: "pass", run: { id: 2 } });
  });
  it("names the first failed step", () => {
    const steps = [
      { name: "npm ci", conclusion: "success" },
      { name: "Run npm test", conclusion: "failure" },
      { name: "Run npm run build", conclusion: "skipped" },
    ];
    expect(failingStep(steps)).toBe("Run npm test");
    expect(failingStep([{ name: "a", conclusion: "success" }])).toBeNull();
    expect(failingStep(undefined)).toBeNull();
  });
});

describe("worktrees", () => {
  const porcelain = [
    "worktree /dev/car-lease",
    "HEAD 1111111111111111111111111111111111111111",
    "branch refs/heads/main",
    "",
    "worktree /dev/car-lease-wt/49",
    "HEAD 2222222222222222222222222222222222222222",
    "branch refs/heads/feat/49-gh-script-ops-agent",
    "",
    "worktree /dev/car-lease-wt/detached",
    "HEAD 3333333333333333333333333333333333333333",
    "detached",
    "",
  ].join("\n");
  const list = parseWorktrees(porcelain);
  it("parses git worktree list --porcelain, first entry primary", () => {
    expect(list).toEqual([
      { path: "/dev/car-lease", head: "1".repeat(40), branch: "main", primary: true },
      { path: "/dev/car-lease-wt/49", head: "2".repeat(40), branch: "feat/49-gh-script-ops-agent", primary: false },
      { path: "/dev/car-lease-wt/detached", head: "3".repeat(40), branch: null, primary: false },
    ]);
  });
  it("matches the worktree for a branch exactly", () => {
    expect(worktreeForBranch(list, "feat/49-gh-script-ops-agent")?.path).toBe("/dev/car-lease-wt/49");
    expect(worktreeForBranch(list, "feat/49")).toBeUndefined();
    expect(worktreeForBranch(list, "main")?.primary).toBe(true);
  });
  it("allows cleanup only for a clean, fully merged, non-primary branch", () => {
    const wt = list[1];
    expect(cleanupDecision({ branch: wt.branch!, worktree: wt, dirty: false, tipMerged: true })).toEqual({ ok: true });
    expect(cleanupDecision({ branch: wt.branch!, worktree: wt, dirty: true, tipMerged: true })).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/uncommitted/),
    });
    expect(cleanupDecision({ branch: wt.branch!, worktree: wt, dirty: false, tipMerged: false })).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/not in the merged PR/),
    });
    expect(cleanupDecision({ branch: "main", worktree: list[0], dirty: false, tipMerged: true }).ok).toBe(false);
    expect(cleanupDecision({ branch: "feat/x", worktree: list[0], dirty: false, tipMerged: true }).ok).toBe(false);
  });
});

describe("openTable", () => {
  it("lists issues and PRs with labels, aligned", () => {
    expect(
      openTable([
        { number: 50, title: "PR title", labels: [], pull_request: {} },
        { number: 9, title: "Issue", labels: [{ name: "status:approved" }, { name: "size:small" }] },
      ]),
    ).toBe("#9   issue  status:approved,size:small  Issue\n#50  pr     -                           PR title");
    expect(openTable([])).toBe("no open issues or PRs");
  });
});
