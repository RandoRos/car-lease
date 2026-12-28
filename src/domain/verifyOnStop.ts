// Pure decision logic behind the Kiro Stop hook (.kiro/hooks/verify-on-stop.json
// → scripts/verify-on-stop.mjs, #44). The script does the IO (git, npm, the
// state file); this decides whether to check and what to tell Kiro.
//
// Kiro CLI on Stop: exit 1 starts another agent turn with STDERR as the
// reason; exit 2 and other codes are informational. tsc exits 2 on a type
// error, so every failure is normalised to 1 here. The IDE sends STDERR of a
// non-zero exit to the agent as a failed hook.

/** Consecutive failing stops before the hook gives up and lets the turn end,
 * so a failure the agent can't fix doesn't loop forever. */
export const MAX_FAILURES = 3;

/** Lines of failing output passed to the agent. */
export const TAIL_LINES = 60;

/** Paths whose changes can break typecheck/tests (git pathspecs). Docs and
 * agent config (AGENTS.md, .kiro/) don't. */
export const SOURCE_PATHSPECS = [
  "src",
  "scripts",
  "public",
  "package.json",
  "package-lock.json",
  "tsconfig*.json",
  "vite.config.ts",
  "index.html",
] as const;

/** Persisted per checkout + session between stops. */
export interface StopState {
  /** Consecutive failing stops so far. */
  failures: number;
  /** HEAD at the previous stop; unset on the first stop of a session. */
  head?: string;
}

export const INITIAL_STATE: StopState = { failures: 0 };

/** Run the checks when sources are dirty, when HEAD moved since the last stop
 * (the agent committed), or while a failure is outstanding. A clean tree on
 * the first stop of a session is skipped: there is nothing of this session's
 * to check (CI covers commits made before the first stop). */
export function needsCheck(input: { dirty: boolean; head: string; state: StopState }): boolean {
  const { dirty, head, state } = input;
  if (dirty || state.failures > 0) return true;
  return state.head !== undefined && state.head !== head;
}

export interface StopOutcome {
  exitCode: 0 | 1;
  stdout: string;
  stderr: string;
  state: StopState;
}

export function skipped(head: string): StopOutcome {
  return {
    exitCode: 0,
    stdout: "verify-on-stop: no source changes, skipped\n",
    stderr: "",
    state: { failures: 0, head },
  };
}

export function lastLines(text: string, n: number = TAIL_LINES): string {
  const lines = text.replace(/\s+$/, "").split("\n");
  return lines.slice(-n).join("\n");
}

/** Outcome after running `npm run check` (typecheck + tests). */
export function afterCheck(input: {
  head: string;
  state: StopState;
  failed: readonly { name: string; output: string }[];
}): StopOutcome {
  const { head, state, failed } = input;
  if (failed.length === 0) {
    return {
      exitCode: 0,
      stdout: "verify-on-stop: typecheck + tests passed\n",
      stderr: "",
      state: { failures: 0, head },
    };
  }
  const failures = state.failures + 1;
  const names = failed.map((f) => f.name).join(" and ");
  if (failures > MAX_FAILURES) {
    // Exit 0 so the turn ends; the agent must report it, not keep retrying.
    return {
      exitCode: 0,
      stdout:
        `verify-on-stop: ${names} still failing after ${MAX_FAILURES} retries: ` +
        "report the failure to the owner and stop.\n",
      stderr: "",
      state: { failures, head },
    };
  }
  const body = failed
    .map((f) => `--- ${f.name} (last ${TAIL_LINES} lines) ---\n${lastLines(f.output)}`)
    .join("\n");
  return {
    exitCode: 1,
    stdout: "",
    stderr:
      `verify-on-stop: ${names} failed (attempt ${failures} of ${MAX_FAILURES}).\n${body}\n` +
      "Fix the cause; do not edit pinned values or weaken tests.\n",
    state: { failures, head },
  };
}

/** Parses the state file; anything unreadable starts fresh. */
export function parseState(text: string | undefined): StopState {
  if (!text) return INITIAL_STATE;
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v !== "object" || v === null) return INITIAL_STATE;
    const { failures, head } = v as Record<string, unknown>;
    return {
      failures: Number.isInteger(failures) && (failures as number) >= 0 ? (failures as number) : 0,
      ...(typeof head === "string" ? { head } : {}),
    };
  } catch {
    return INITIAL_STATE;
  }
}

/** Session id from the hook event on STDIN (CLI sends `session_id`; the IDE
 * may send nothing). */
export function sessionIdOf(stdin: string): string {
  try {
    const v: unknown = JSON.parse(stdin);
    const id = (v as { session_id?: unknown } | null)?.session_id;
    return typeof id === "string" && id ? id : "nosession";
  } catch {
    return "nosession";
  }
}
