import type { CurrentCar } from "./types.ts";

// Defaults for "what I pay today", used to compare a configured lease against
// the current car. The user edits these in the TCO "Current" card; edits live
// in the store and persist to localStorage (see baseline.ts), so changing the
// values here only affects visitors who haven't edited, or who press Reset.
// Every field is EUR; leave 0 if unknown. Monthly fields are €/month, yearly
// fields €/year.
export const defaultCurrentCar: CurrentCar = {
  label: "My current car",
  monthlyPayment: 618,
  annualTax: 245,
  mtpl: 149.52, // Liikluskindlustus, €/yr (billed 6-monthly/yearly)
  kasko: 57.1, // Kasko, €/mo
  fuelPerMonth: 0,
  maintenancePerMonth: 0,
  otherPerMonth: 0,
};
