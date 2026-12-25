import type { CurrentCar } from "./types.ts";

// Parsing, validation and (de)serialisation of the user-edited current-car
// baseline. Pure: the store owns the localStorage IO and only hands strings in
// and out of here, so all of this runs in plain node tests.

export const BASELINE_STORAGE_KEY = "carlease:currentCar";

// Units are part of the v1 contract: mtpl is ANNUAL €, kasko MONTHLY €,
// annualTax €/yr, everything else €/mo. Any unit or shape change must bump
// this and add a migration step in parseStoredBaseline.
export const BASELINE_VERSION = 1;

/** Every numeric baseline field. `label` is fixed and never stored. */
export type BaselineField = Exclude<keyof CurrentCar, "label">;

export interface BaselineFieldMeta {
  key: BaselineField;
  label: string;
  unit: "mo" | "yr";
}

// A Record (not a bare array) so tsc fails if a CurrentCar field is added
// without form metadata.
const fieldMeta: Record<BaselineField, Omit<BaselineFieldMeta, "key">> = {
  monthlyPayment: { label: "Lease / loan", unit: "mo" },
  annualTax: { label: "Aastamaks", unit: "yr" },
  mtpl: { label: "Liikluskindlustus", unit: "yr" },
  kasko: { label: "Kasko", unit: "mo" },
  fuelPerMonth: { label: "Fuel / charging", unit: "mo" },
  maintenancePerMonth: { label: "Maintenance", unit: "mo" },
  otherPerMonth: { label: "Other", unit: "mo" },
};

/** Form order + labels + units, the single source for the baseline form. */
export const baselineFields: BaselineFieldMeta[] = (
  Object.keys(fieldMeta) as BaselineField[]
).map((key) => ({ key, ...fieldMeta[key] }));

/** "Kasko (€/mo)" — the label with its unit, as shown next to the input. */
export function baselineFieldLabel(f: BaselineFieldMeta): string {
  return `${f.label} (€/${f.unit})`;
}

export function isValidAmount(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n) && n >= 0;
}

// Plain digits with an optional `.` or `,` decimal part. Estonian users type
// "57,1". The strict shape rejects "-5", "1e3", "0x10", "Infinity" and "12,"
// that Number() would otherwise accept or coerce.
const AMOUNT_RE = /^\d+(?:[.,]\d+)?$/;

/** Parse a user-typed euro amount, or null if it isn't a valid amount ≥ 0. */
export function parseAmount(input: string): number | null {
  const s = input.trim();
  if (!AMOUNT_RE.test(s)) return null;
  const n = Number(s.replace(",", "."));
  return isValidAmount(n) ? n : null;
}

/**
 * Read a stored baseline. Anything unreadable (missing, bad JSON, wrong shape,
 * unknown version) yields the defaults; within a v1 blob each field is checked
 * on its own and falls back to its default when missing or invalid.
 */
export function parseStoredBaseline(
  raw: string | null,
  defaults: CurrentCar,
): CurrentCar {
  const result: CurrentCar = { ...defaults };
  if (raw == null) return result;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return result;
  }
  if (!isRecord(parsed) || parsed.v !== BASELINE_VERSION) return result;
  const stored = parsed.currentCar;
  if (!isRecord(stored)) return result;
  for (const { key } of baselineFields) {
    const value = stored[key];
    if (isValidAmount(value)) result[key] = value;
  }
  return result;
}

export function serializeBaseline(c: CurrentCar): string {
  const currentCar: Partial<Record<BaselineField, number>> = {};
  for (const { key } of baselineFields) currentCar[key] = c[key];
  return JSON.stringify({ v: BASELINE_VERSION, currentCar });
}

export function isDefaultBaseline(c: CurrentCar, defaults: CurrentCar): boolean {
  return baselineFields.every(({ key }) => c[key] === defaults[key]);
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}
