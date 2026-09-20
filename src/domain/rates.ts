import type { Car, Rates } from "./types.ts";

// Reference interest rates used to compute the effective lease APR.
//   effective rate = car.baseRate (dealer spread) + euribor3m
// euribor3m is refreshed live from the ECB on load (see ratesFetch.ts);
// this hardcoded value is the fallback when the fetch fails.
export const rates: Rates = {
  euribor3m: 2.51, // €URIBOR 3M in percent — ECB monthly, 2026-08
  euribor3mUpdated: "2026-08", // ISO date/month — when last synced
};

// Effective interest rate (percent) for a car. Falls back to 4.0 when a car
// has no baseRate — matches the historical default.
export function effectiveInterestRate(car: Car | undefined | null): number {
  if (!car || car.baseRate == null) return 4.0;
  return car.baseRate + (rates.euribor3m || 0);
}
