import type { CurrentCar } from "./types.ts";
import { insuranceForCurrent, type Insurance } from "./insurance.ts";
import type { AllIn } from "./pricing.ts";

// Configured car vs the user's current car (#40), shared by the Financial
// Summary, the TCO panel and the mobile bar so all three show one delta.

export interface CurrentCosts {
  /** €/mo. */
  lease: number;
  /** €/yr. */
  annualTax: number;
  /** The baseline is the user's own input, so every part counts as known
   * (0 kasko on an owned car can be real). */
  insurance: Insurance;
  /** €/mo each. */
  running: { fuel: number; maintenance: number; other: number; total: number };
  /** lease + (annualTax + insurance.annual) / 12. Running costs are NOT in it,
   * matching the configured car's "Kokku kuus". */
  allIn: number;
  /** allIn + running.total: the user's full monthly figure. */
  allInWithRunning: number;
}

export function currentCosts(c: CurrentCar): CurrentCosts {
  const lease = c.monthlyPayment || 0;
  const annualTax = c.annualTax || 0;
  const insurance = insuranceForCurrent(c);
  const fuel = c.fuelPerMonth || 0;
  const maintenance = c.maintenancePerMonth || 0;
  const other = c.otherPerMonth || 0;
  const total = fuel + maintenance + other;
  const allIn = lease + (annualTax + insurance.annual) / 12;
  return {
    lease,
    annualTax,
    insurance,
    running: { fuel, maintenance, other, total },
    allIn,
    allInWithRunning: allIn + total,
  };
}

/** Per-part deltas, configured − current. null where the configured car's
 * part isn't quoted, so the UI never shows a made-up saving. */
export interface PartDeltas {
  /** €/yr. */
  annualTax: number;
  /** €/yr. */
  mtpl: number | null;
  /** €/mo. */
  kasko: number | null;
  /** €/yr, only when both parts are known. */
  insurance: number | null;
}

export interface AllInComparison {
  /** €/mo, comparable basis (= cfg.allIn). */
  configured: number;
  /** €/mo, the same items only. */
  current: number;
  /** configured − current: the one "vs current" figure. */
  delta: number;
  /** cfg.lease − current lease (the secondary "Liising" line). */
  leaseDelta: number;
  /** What was left out of the current side: insurance parts not quoted for
   * the configured car, and running costs (€/mo) until #5 models them. */
  excludes: { mtpl: boolean; kasko: boolean; running: number };
  parts: PartDeltas;
}

// Like-for-like: an insurance part unknown on the configured car is left out
// of BOTH sides. Otherwise the baseline's MTPL shows up as a hidden saving
// (the iX3 40 had no MTPL quote and "saved" 12.46 €/mo). Running costs are
// left out on both sides until #5 adds an energy part to AllIn.
export function compareToCurrent(cfg: AllIn, c: CurrentCar): AllInComparison {
  const cur = currentCosts(c);
  const ins = cfg.insurance;
  const curIns = cur.insurance;
  const currentAnnual =
    cur.annualTax +
    (ins.mtplKnown ? curIns.mtplAnnual : 0) +
    (ins.kaskoKnown ? curIns.kaskoAnnual : 0);
  const current = cur.lease + currentAnnual / 12;
  return {
    configured: cfg.allIn,
    current,
    delta: cfg.allIn - current,
    leaseDelta: cfg.lease - cur.lease,
    excludes: { mtpl: !ins.mtplKnown, kasko: !ins.kaskoKnown, running: cur.running.total },
    parts: {
      annualTax: cfg.annualTax - cur.annualTax,
      mtpl: ins.mtplKnown ? ins.mtplAnnual - curIns.mtplAnnual : null,
      kasko: ins.kaskoKnown ? ins.kaskoMonthly - curIns.kaskoMonthly : null,
      insurance: ins.known ? ins.annual - curIns.annual : null,
    },
  };
}

/** The caveat words for an excluded insurance part, or null when complete. */
export function insuranceCaveat(excludes: { mtpl: boolean; kasko: boolean }): string | null {
  if (excludes.mtpl && excludes.kasko) return "ilma kindlustuseta";
  if (excludes.mtpl) return "ilma liikluskindlustuseta";
  if (excludes.kasko) return "ilma kaskota";
  return null;
}

/** Every caveat that applies to the all-in delta, in display order. */
export function comparisonCaveats(cmp: AllInComparison): string[] {
  const out: string[] = [];
  const ins = insuranceCaveat(cmp.excludes);
  if (ins) out.push(ins);
  if (cmp.excludes.running > 0) out.push("ei sisalda kütust, hooldust ega muud");
  return out;
}
