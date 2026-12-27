import type { Car, LeaseParams, Preset, TaxConfig } from "./types.ts";
import { optionsForPreset } from "./options.ts";
import { monthlyAllIn, paramsForCar, type AllIn } from "./pricing.ts";

// Model comparison rows, badges and sorting (#40).

export type SortKey = "lease" | "allIn" | "totalOverTerm" | "regTax" | "annualTax" | "insurance";
/** Same strings as aria-sort, so a header can pass it through. */
export type SortDir = "ascending" | "descending";

export const DEFAULT_SORT: { key: SortKey; dir: SortDir } = {
  key: "totalOverTerm",
  dir: "ascending",
};

export interface ComparisonRow {
  car: Car;
  fin: AllIn;
  badge: "cheapest" | "priciest" | null;
}

/** One row per car in catalogue order, each at its own live rate unless the
 * user overrode the rate, with Cheapest/Priciest by total over term. */
export function comparisonRows(
  cars: readonly Car[],
  preset: Preset,
  params: LeaseParams,
  rateOverridden: boolean,
  taxConfig: TaxConfig,
): ComparisonRow[] {
  const base = cars.map((car) => ({
    car,
    fin: monthlyAllIn(
      car,
      optionsForPreset(car, preset),
      paramsForCar(car, params, rateOverridden),
      taxConfig,
    ),
  }));
  // Ranked by total over term (it carries downpayment and insurance, which
  // €/mo hides), and only among fully quoted cars: an unquoted car's total
  // is a lower bound. One car alone can't be "cheapest".
  const ranked = base.filter((r) => r.fin.insurance.known).map((r) => r.fin.totalOverTerm);
  const canRank = ranked.length >= 2;
  const min = Math.min(...ranked);
  const max = Math.max(...ranked);
  return base.map((r) => {
    let badge: ComparisonRow["badge"] = null;
    if (canRank && r.fin.insurance.known) {
      // Ties all get the badge.
      if (r.fin.totalOverTerm === min) badge = "cheapest";
      else if (r.fin.totalOverTerm === max) badge = "priciest";
    }
    return { ...r, badge };
  });
}

export function sortValue(fin: AllIn, key: SortKey): number {
  switch (key) {
    case "lease":
      return fin.lease;
    case "allIn":
      return fin.allIn;
    case "totalOverTerm":
      return fin.totalOverTerm;
    case "regTax":
      return fin.regTax;
    case "annualTax":
      return fin.annualTax;
    case "insurance":
      return fin.insurance.annual;
  }
}

/** Stable: ties keep the input (catalogue) order. By insurance, rows without
 * full quotes go last in both directions, in input order, since their
 * known-part sum isn't a value to rank. By allIn / total they sort by value
 * and the table marks them "ilma …". */
export function sortRows(
  rows: readonly ComparisonRow[],
  key: SortKey,
  dir: SortDir,
): ComparisonRow[] {
  const sign = dir === "ascending" ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (key === "insurance") {
      const ak = a.fin.insurance.known;
      const bk = b.fin.insurance.known;
      if (ak !== bk) return ak ? -1 : 1;
      if (!ak) return 0;
    }
    return sign * (sortValue(a.fin, key) - sortValue(b.fin, key));
  });
}
