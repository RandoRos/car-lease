// Pure helpers behind `npm run smoke` (scripts/smoke.mjs, #44). No Node or
// DOM APIs, so Vitest and tsc cover the logic and the script stays IO glue.
import type { CarModel } from "./models.ts";

export const SMOKE_WIDTHS = [390, 1440] as const;

/** Text each picker card's title starts with: the model label on a
 * multi-variant card (ModelCard; the shown variant follows it, #30, and
 * depends on the selection), the car name on a single-variant one (Card). */
export function pickerLabels(models: readonly CarModel[]): string[] {
  return models.map((m) => (m.variants.length > 1 ? m.label : m.variants[0].name));
}

/** Requests served by the smoke server itself (or inline/data URLs). Anything
 * else (Google Fonts, the ECB) is external and blocked unless --online, so a
 * run doesn't depend on the network. */
export function isLocalRequest(url: string, origin: string): boolean {
  if (/^(data|blob|about|chrome|devtools):/.test(url)) return true;
  try {
    return new URL(url).origin === origin;
  } catch {
    return false;
  }
}

/** Browser-generated entries that say nothing about the app: the automatic
 * /favicon.ico request (the app has no icon, the same 404 happens on Vercel)
 * and chrome.runtime errors from extensions a managed Chrome force-installs
 * even into a fresh profile. Extension console output is dropped earlier, by
 * execution context (scripts/smoke.mjs). */
export function isBrowserNoise(entry: { text: string; url?: string }, origin: string): boolean {
  if (entry.url === origin + "/favicon.ico") return true;
  return entry.text.startsWith("Unchecked runtime.lastError");
}

export interface SmokeCheck {
  width: number;
  name: string;
  ok: boolean;
  detail?: string;
}

/** A browser-side problem; any of these fails the run. */
export interface SmokeProblem {
  width: number;
  kind: "exception" | "console.error" | "log.error" | "http" | "load-failed";
  text: string;
  url?: string;
}

export interface SmokeVerdict {
  exitCode: 0 | 1;
  lines: string[];
}

/** One PASS/FAIL line per check, one FAIL line per problem, then a summary. */
export function smokeVerdict(
  checks: readonly SmokeCheck[],
  problems: readonly SmokeProblem[],
  extras: { warnings?: number; blocked?: number } = {},
): SmokeVerdict {
  const lines = checks.map(
    (c) => `${c.ok ? "PASS" : "FAIL"} ${c.width} ${c.name}${c.detail ? `: ${c.detail}` : ""}`,
  );
  for (const p of problems)
    lines.push(`FAIL ${p.width} ${p.kind}: ${p.text}${p.url ? ` (${p.url})` : ""}`);
  const failedChecks = checks.filter((c) => !c.ok).length;
  const failed = failedChecks > 0 || problems.length > 0 || checks.length === 0;
  lines.push(
    `${failed ? "FAIL" : "PASS"}: ${checks.length - failedChecks}/${checks.length} checks, ` +
      `${problems.length} error(s), ${extras.warnings ?? 0} warning(s), ` +
      `${extras.blocked ?? 0} blocked external request(s)`,
  );
  return { exitCode: failed ? 1 : 0, lines };
}

/** #40: the summary, the TCO heading and the mobile bar render one all-in
 * delta, each tagged `data-allin-delta`. Passes when all `expected` places
 * are present and agree. */
export function allInDeltaCheck(
  values: readonly string[],
  expected = 3,
): { ok: boolean; detail: string } {
  const distinct = [...new Set(values)];
  const ok = values.length === expected && distinct.length === 1;
  return { ok, detail: `${values.length} places: ${distinct.join(" | ") || "none"}` };
}

/** The one column header carrying aria-sort, as "label direction"; null when
 * none or more than one does (ARIA allows only one sorted column). */
export function activeSort(
  headers: readonly { label: string; sort: string | null }[],
): string | null {
  const active = headers.filter((h) => h.sort);
  return active.length === 1 ? `${active[0].label} ${active[0].sort}` : null;
}
