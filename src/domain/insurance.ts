import type { Car, CurrentCar } from "./types.ts";

// Insurance unit model (deliberate, because the two are billed differently):
//   - MTPL (Liikluskindlustus) is stored ANNUAL € (it's billed 6-monthly /
//     yearly and is cheaper that way, so an annual figure is natural).
//   - kasko is stored MONTHLY € — either a single `kasko` value or, when
//     `kaskoOffers` is set, the AVERAGE of those monthly offers.
// All totals combine them in a common unit: annual = mtpl + kaskoMonthly * 12.

const average = (nums: number[]): number =>
  nums.length ? nums.reduce((sum, n) => sum + n, 0) / nums.length : 0;

// Monthly kasko for a car: the average of `kaskoOffers` when present,
// otherwise the single `kasko` value (both monthly €). 0 when neither is set.
export function kaskoMonthly(car: Pick<Car, "kasko" | "kaskoOffers">): number {
  const offers = car.kaskoOffers;
  if (offers && offers.length) return average(offers);
  return car.kasko || 0;
}

export function kaskoAnnual(car: Pick<Car, "kasko" | "kaskoOffers">): number {
  return kaskoMonthly(car) * 12;
}

export interface Insurance {
  mtplAnnual: number;
  kaskoMonthly: number;
  kaskoAnnual: number;
  /** Combined ANNUAL insurance: mtpl (annual) + kasko monthly × 12. */
  annual: number;
  /** Combined MONTHLY insurance: annual / 12. */
  monthly: number;
}

// Combined insurance for a configured car. mtpl is annual €; kasko monthly €.
export function insuranceFor(car: Pick<Car, "mtpl" | "kasko" | "kaskoOffers">): Insurance {
  const mtplAnnual = car.mtpl || 0;
  const kMonthly = kaskoMonthly(car);
  const kAnnual = kMonthly * 12;
  const annual = mtplAnnual + kAnnual;
  return {
    mtplAnnual,
    kaskoMonthly: kMonthly,
    kaskoAnnual: kAnnual,
    annual,
    monthly: annual / 12,
  };
}

// Same, for the current-car baseline (fixed shape, kasko is a single monthly
// value — no offers array on the baseline).
export function insuranceForCurrent(
  c: Pick<CurrentCar, "mtpl" | "kasko">,
): Insurance {
  const mtplAnnual = c.mtpl || 0;
  const kMonthly = c.kasko || 0;
  const kAnnual = kMonthly * 12;
  const annual = mtplAnnual + kAnnual;
  return {
    mtplAnnual,
    kaskoMonthly: kMonthly,
    kaskoAnnual: kAnnual,
    annual,
    monthly: annual / 12,
  };
}
