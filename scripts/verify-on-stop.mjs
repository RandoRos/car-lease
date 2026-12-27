// Kiro Stop hook (.kiro/hooks/verify-on-stop.json, #44): runs
// `npm run typecheck` and `npm test` when the agent ends a turn with source
// changes, and asks for another turn when they fail.
//
//  - Skips (exit 0, one line) when nothing under src/, scripts/, public/ or
//    the build config changed and HEAD didn't move, so Q&A and plan-only
//    turns cost nothing.
//  - Failure: the last 60 lines of each failing command on STDERR, exit 1
//    (tsc exits 2, which Kiro CLI ignores on Stop). The CLI starts another
//    turn with that as the reason; the IDE shows it to the agent as a failed
//    hook.
//  - After 3 consecutive failing stops it prints a give-up line and exits 0,
//    so a failure the agent can't fix doesn't loop.
//
// State (failure count, last HEAD) lives in
// $TMPDIR/car-lease-verify-on-stop/<sha1(checkout + session)>.json, so
// parallel agents in other worktrees or sessions don't share a counter. The
// decisions are pure in src/domain/verifyOnStop.ts (unit-tested).
//
// Manual run: node --experimental-strip-types scripts/verify-on-stop.mjs < /dev/null
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  afterCheck,
  needsCheck,
  parseState,
  sessionIdOf,
  skipped,
  SOURCE_PATHSPECS,
} from "../src/domain/verifyOnStop.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

// The CLI sends the event JSON on STDIN; the IDE may leave STDIN open and
// empty, so don't wait for EOF longer than a second.
async function readStdin() {
  if (process.stdin.isTTY) return "";
  return await new Promise((resolve) => {
    let buf = "";
    const done = () => {
      clearTimeout(timer);
      process.stdin.pause();
      resolve(buf);
    };
    const timer = setTimeout(done, 1000);
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (buf += c));
    process.stdin.on("end", done);
    process.stdin.on("error", done);
  });
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
    maxBuffer: 64 * 1024 * 1024,
  });
  return { ok: r.status === 0, output: (r.stdout ?? "") + (r.stderr ?? "") + (r.error ? String(r.error) : "") };
}

const session = sessionIdOf(await readStdin());
const stateDir = path.join(tmpdir(), "car-lease-verify-on-stop");
const stateFile = path.join(
  stateDir,
  createHash("sha1").update(ROOT + "\0" + session).digest("hex") + ".json",
);
const state = parseState(await readFile(stateFile, "utf8").catch(() => undefined));

const status = run("git", ["status", "--porcelain", "--", ...SOURCE_PATHSPECS]);
const headRun = run("git", ["rev-parse", "HEAD"]);
const head = headRun.ok ? headRun.output.trim() : "unknown";
// Not a git checkout (or git missing): check rather than skip.
const dirty = !status.ok || status.output.trim() !== "";

let outcome;
if (!needsCheck({ dirty, head, state })) {
  outcome = skipped(head);
} else {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const failed = [];
  for (const [name, script] of [["typecheck", "typecheck"], ["tests", "test"]]) {
    const r = run(npm, ["run", script]);
    if (!r.ok) failed.push({ name, output: r.output });
  }
  outcome = afterCheck({ head, state, failed });
}

await mkdir(stateDir, { recursive: true });
await writeFile(stateFile, JSON.stringify(outcome.state) + "\n");
process.stdout.write(outcome.stdout);
process.stderr.write(outcome.stderr);
process.exitCode = outcome.exitCode;
