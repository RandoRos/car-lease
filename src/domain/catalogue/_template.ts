// Template for a new car. Copy to catalogue/<brand>/<carId>.ts (brand folder =
// brand lowercased, spaces → "-"), fill every value from an official source,
// turn `export const carTemplate = {…} satisfies Required<RawCar>` into
// `const car: RawCar = {…}; export default car;`, and add the import to the
// ordered list in domain/cars.ts. Delete fields that don't apply (all
// optional ones can go). Never guess a figure: leave it out and ask.
//
// The placeholders below deliberately fail catalogue.test.ts, so a car copied
// without filling them in can't pass.
//
// Not imported by the app. `satisfies Required<…>` makes tsc fail when a new
// field is added to Car or CarOption without being documented here.
import type { RawCar, RawCarOption } from "./shared.ts";

const exampleOption = {
  // Exactly as the configurator names it; `contains` and the "Sisaldub" pill
  // match on this string, so keep names unique within the car.
  name: "TODO option name",
  // € incl. VAT (km-ga), as the configurator lists it for this car. 0 for
  // standard equipment that should still show as a row.
  price: 0,
  // Manufacturer option code (BMW SA-Nr. "337", rims "3SL", paint "C7U").
  // Not shown in the UI.
  code: "TODO",
  // Mutually-exclusive dropdown id ("paint", "rims", "interior", "mbPackage",
  // "teslaVersion"). A new id must be registered in sections.ts (groupLabels,
  // groupDefaultLabels, a section's `groups`). Omit for a plain toggle.
  group: "rims",
  // Dealer-required: always on, no "none" in its group. At most one per group.
  required: false,
  // Included by the "recommended" preset.
  recommended: false,
  // Exact names of other options of THIS car that this tier bundles; they
  // render "Sisaldub: <tier>" and aren't charged twice.
  contains: [],
  // Short Estonian/English summary of what the option includes.
  description: "TODO",
  // Section id override ("appearance" | "packages" | "extras"). Rarely needed.
  section: "extras",
} satisfies Required<RawCarOption>;

export const carTemplate = {
  // Stable snake_case id, also the file name. Option ids are "<id>#<index>",
  // so never rename it once the car is in use.
  id: "TODO_brand_model",
  // Brand as shown in the picker; decides the folder (brandSlug).
  brand: "TODO",
  // Full display name incl. variant, e.g. "BMW X3 M50".
  name: "TODO",
  // Model this car is a variant of, when the catalogue has other engines or
  // trims of it, e.g. "BMW X3" for name "BMW X3 M50". Variants with the same
  // brand + model share one picker card; the dropdown label is the name
  // minus this prefix ("M50"), so start `name` with it. Spell it exactly the
  // same in every variant. Fully electric cars are never grouped with ICE or
  // PHEV variants (the iX3 is not an X3): catalogue.test.ts fails on a mix.
  // Omit for a standalone car.
  model: "TODO",
  // Hide from picker/comparison but keep the data.
  disabled: false,
  // € incl. VAT (km-ga): configurator base price of the variant, no options.
  basePrice: 0,
  // € off basePrice from the dealer offer / campaign. 0 if none.
  discount: 0,
  // "ice" | "phev" | "ev". Picks the tax mass threshold (2000 / 2200 / 2400 kg).
  powertrain: "ev",
  // "petrol" | "diesel" | "phev" | "electric". Must match powertrain:
  // ev↔electric, phev↔phev, ice↔petrol|diesel.
  fuel: "electric",
  // WLTP combined CO2, g/km (spec sheet / "Tehnilised andmed"). ev = 0.
  co2: 0,
  // täismass (maximum / gross laden mass), kg, NOT tühimass or curb weight.
  // Both Estonian taxes use täismass: MSMS § 12 (annual) and LS § 190²²
  // (registration); LS § 2 p 89 defines it as the manufacturer's maximum mass
  // with driver, passengers and load. Spec sheet: "Täismass" /
  // "Lubatud täismass" / "Max. permissible weight".
  mass: 0,
  // Maximum system power, kW (not hp).
  powerKw: 0,
  // Dealer interest spread, percent. Effective rate = baseRate + EURIBOR 3M.
  baseRate: 0,
  // Liikluskindlustus (MTPL), ANNUAL € from an insurer quote.
  mtpl: 0,
  // Kasko, MONTHLY € from one quote. Ignored when kaskoOffers is set.
  kasko: 0,
  // Several kasko quotes, MONTHLY € each; the app averages them.
  kaskoOffers: [],
  // Preview crop: width in percent (>100 zooms) and CSS object-position.
  cropWidth: 100,
  cropAnchor: "left",
  // What the app renders per preset: always a local path written by
  // `npm run images:fetch` (extension from the downloaded bytes). Never a URL.
  images: {
    required: "/images/cars/TODO/required.webp",
    recommended: "/images/cars/TODO/recommended.webp",
    full: "/images/cars/TODO/full.webp",
  },
  // Configurator image URL per preset (https), copied from the manufacturer's
  // configurator. images:fetch downloads these. Never reuse another car's.
  imageSources: {
    required: "https://TODO",
    recommended: "https://TODO",
    full: "https://TODO",
  },
  // Configurator / price list the figures above were read from, and the day.
  source: {
    url: "https://TODO",
    retrieved: "YYYY-MM-DD",
    note: "TODO build code, dealer quote no., anything the URL doesn't show",
  },
  // Append new options at the end; never reorder (ids are positional).
  // paintOptions({ ... }) from shared.ts builds the standard BMW-style paint
  // group.
  options: [exampleOption],
} satisfies Required<RawCar>;
