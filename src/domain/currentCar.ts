import type { CurrentCar } from "./types.ts";

// Your current car — real numbers so the app can compare a configured lease
// against what you already pay today. Every field is EUR; leave 0 if unknown.
// Monthly fields are €/month, yearly fields €/year. Combined totals are
// derived in the TCO section — no need to sum by hand.
export const currentCar: CurrentCar = {
  label: "My current car",
  monthlyPayment: 614,
  annualTax: 245,
  mtpl: 0, // Liikluskindlustus, €/yr
  kasko: 57.1, // Kasko, €/yr
  fuelPerMonth: 0,
  maintenancePerMonth: 0,
  otherPerMonth: 0,
};

// Baseline used by the summary + mobile-bar delta lines.
export const baseline = {
  annualTax: currentCar.annualTax,
  monthlyPayment: currentCar.monthlyPayment,
};
