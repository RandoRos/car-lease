import { describe, expect, it } from "vitest";
import {
  afterCheck,
  INITIAL_STATE,
  lastLines,
  MAX_FAILURES,
  needsCheck,
  parseState,
  sessionIdOf,
  skipped,
} from "./verifyOnStop.ts";

const typeError = {
  name: "typecheck",
  output: "src/domain/tax.ts(3,7): error TS2322: Type 'string' is not assignable to type 'number'.",
};

describe("needsCheck", () => {
  it("skips a clean tree on the first stop of a session", () => {
    expect(needsCheck({ dirty: false, head: "a", state: INITIAL_STATE })).toBe(false);
  });
  it("skips a clean tree when HEAD hasn't moved and nothing is failing", () => {
    expect(needsCheck({ dirty: false, head: "a", state: { failures: 0, head: "a" } })).toBe(false);
  });
  it("checks dirty sources, a moved HEAD (a commit) and an outstanding failure", () => {
    expect(needsCheck({ dirty: true, head: "a", state: INITIAL_STATE })).toBe(true);
    expect(needsCheck({ dirty: false, head: "b", state: { failures: 0, head: "a" } })).toBe(true);
    expect(needsCheck({ dirty: false, head: "a", state: { failures: 1, head: "a" } })).toBe(true);
  });
});

describe("afterCheck", () => {
  it("passes with exit 0 and resets the counter", () => {
    const o = afterCheck({ head: "a", state: { failures: 2, head: "a" }, failed: [] });
    expect(o.exitCode).toBe(0);
    expect(o.stdout).toBe("verify-on-stop: typecheck + tests passed\n");
    expect(o.state).toEqual({ failures: 0, head: "a" });
  });

  it("fails with exit 1 (never tsc's 2) and the output on STDERR", () => {
    const o = afterCheck({ head: "a", state: INITIAL_STATE, failed: [typeError] });
    expect(o.exitCode).toBe(1);
    expect(o.stdout).toBe("");
    expect(o.stderr).toContain("typecheck failed (attempt 1 of 3)");
    expect(o.stderr).toContain("error TS2322");
    expect(o.stderr).toContain("do not edit pinned values or weaken tests");
    expect(o.state.failures).toBe(1);
  });

  it(`blocks ${MAX_FAILURES} times in a row, then gives up with exit 0`, () => {
    let state = INITIAL_STATE;
    const codes: number[] = [];
    for (let i = 0; i < MAX_FAILURES + 2; i++) {
      const o = afterCheck({ head: "a", state, failed: [typeError, { name: "tests", output: "1 failed" }] });
      codes.push(o.exitCode);
      state = o.state;
      if (o.exitCode === 0) {
        expect(o.stdout).toContain("still failing after 3 retries: report the failure to the owner");
        expect(o.stderr).toBe("");
      }
    }
    expect(codes).toEqual([1, 1, 1, 0, 0]);
  });

  it("a pass after the give-up re-arms the hook", () => {
    const passed = afterCheck({ head: "a", state: { failures: 4, head: "a" }, failed: [] });
    expect(afterCheck({ head: "a", state: passed.state, failed: [typeError] }).exitCode).toBe(1);
  });

  it("skipped() resets the counter and records HEAD", () => {
    expect(skipped("c")).toEqual({
      exitCode: 0,
      stdout: "verify-on-stop: no source changes, skipped\n",
      stderr: "",
      state: { failures: 0, head: "c" },
    });
  });
});

describe("helpers", () => {
  it("lastLines keeps the tail without trailing blank lines", () => {
    const text = Array.from({ length: 100 }, (_, i) => `l${i}`).join("\n") + "\n\n";
    const tail = lastLines(text).split("\n");
    expect(tail).toHaveLength(60);
    expect(tail[0]).toBe("l40");
    expect(tail.at(-1)).toBe("l99");
  });
  it("parseState tolerates missing or broken files", () => {
    expect(parseState(undefined)).toEqual(INITIAL_STATE);
    expect(parseState("not json")).toEqual(INITIAL_STATE);
    expect(parseState('{"failures":-3,"head":7}')).toEqual({ failures: 0 });
    expect(parseState('{"failures":2,"head":"abc"}')).toEqual({ failures: 2, head: "abc" });
  });
  it("sessionIdOf reads the CLI event and falls back for the IDE", () => {
    expect(sessionIdOf('{"hook_event_name":"Stop","cwd":"/x","session_id":"abc-123"}')).toBe("abc-123");
    expect(sessionIdOf("")).toBe("nosession");
    expect(sessionIdOf('{"hook_event_name":"Stop"}')).toBe("nosession");
  });
});
