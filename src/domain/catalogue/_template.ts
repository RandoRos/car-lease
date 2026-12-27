// Template for a new model. Copy to catalogue/<brand>/<modelId>.ts (brand
// folder = brand lowercased, spaces → "-"), fill every value from an
// official source, turn `export const modelTemplate = {…} satisfies
// Required<RawModel>` into `export default defineModel({…});` (import
// defineModel from "../shared.ts"), and add the import to catalogueModels in
// domain/cars.ts. Delete fields that don't apply (all optional ones can go).
// Never guess a figure: leave it out and ask.
//
// Another engine or trim of an existing model is one more entry in that
// model file's `variants`, not a new file.
//
// The placeholders below deliberately fail catalogue.test.ts, so a model
// copied without filling them in can't pass.
//
// Not imported by the app. `satisfies Required<…>` makes tsc fail when a new
// field is added to RawModel, RawVariant, ModelOption or VariantOptionPatch
// without being documented here.
import type {
  ModelOption,
  RawModel,
  RawVariant,
  VariantOptionPatch,
} from "./shared.ts";

const exampleOption = {
  // Exactly as the configurator names it. Names may repeat (two rims with one
  // name at different prices); the key tells them apart.
  name: "TODO option name",
  // € incl. VAT (km-ga), as the configurator lists it. 0 for standard
  // equipment that should still show as a row. A variant with another price
  // overrides it.
  price: 0,
  // Manufacturer option code (BMW SA-Nr. "337", rims "3SL", paint "C7U").
  // Not shown in the UI.
  code: "TODO",
  // Mutually-exclusive dropdown id ("paint", "rims", "interior", "mbPackage",
  // "teslaVersion"). A new id must be registered in sections.ts (groupLabels,
  // groupDefaultLabels, a section's `groups`). Omit for a plain toggle.
  group: "rims",
  // Dealer-required on every variant: always on, no "none" in its group. At
  // most one per group per variant. Required on some variants only? Leave it
  // out here and mark those variants "required".
  required: false,
  // Included by the "recommended" preset.
  recommended: false,
  // Keys of other options of THIS model that this tier bundles; they render
  // "Sisaldub: <tier>" and aren't charged twice.
  contains: [],
  // Short Estonian/English summary of what the option includes.
  description: "TODO",
  // Section id override ("appearance" | "packages" | "extras"). Rarely needed.
  section: "extras",
  // Where `price` came from (#36): "ee-config" (configure.bmw.ee or another
  // Estonian configurator), "ee-offer" (the Estonian dealer offer) or
  // "de-converted" (a BMW.de price through domain/priceConvert.ts, shown with
  // an "Est." badge). Precedence: ee-config > ee-offer > de-converted. Paint is
  // never de-converted: without an Estonian price, leave the paint out. Omit
  // on data that predates #36.
  priceSource: "ee-config",
  // Price while another option of THIS model is fitted, by key ("In
  // Verbindung mit M Sportpaket 100,–"). A number inherits priceSource; use
  // { price, priceSource } when that price has another source. The lowest
  // matching price wins.
  priceWith: { otherKey: { price: 0, priceSource: "ee-config" } },
  // Free (price 0) while any of these keys is fitted. Not fitted
  // automatically: that's what a tier's `contains` does.
  includedWith: [],
  // "Nur in Verbindung mit": a flat key list means any one of them; a list of
  // lists means each inner list needs one. Unmet: the option is disabled with
  // "Nõuab: …", and a change that breaks it removes it (with a notice).
  requires: [],
  // "Nicht in Verbindung mit": keys that can't be fitted together with this
  // option (checked both ways). Picking one swaps the other out, unless the
  // other is dealer-required: then this option is disabled ("Ei sobi: …").
  excludes: [],
  // Curation: hide on every variant without deleting the key (ids stay
  // reserved for shared links). Remove the line to show it again.
  hidden: true,
} satisfies Required<ModelOption>;

// How one option differs on one variant. Instead of an object, an override
// can be "required" (dealer-required here), "included" (standard here: price
// 0, "Standard" badge) or "unavailable" (not offered here, hidden). Each
// field set below replaces the model value. Name, group, code, section,
// contains, requires and excludes can't be overridden.
const exampleOverride = {
  // € on this variant.
  price: 0,
  // true: dealer-required on this variant. false: not required here although
  // the model option is.
  required: false,
  // Same as "included". Can't be combined with required: true or a price.
  included: false,
  recommended: false,
  description: "TODO",
  // Per-engine price facts (#36); each replaces the model value wholesale. A
  // variant that sets `price` on an option with a priceSource sets
  // priceSource too.
  priceSource: "ee-config",
  priceWith: {},
  includedWith: [],
} satisfies Required<VariantOptionPatch>;

const exampleVariant = {
  // Stable snake_case car id. Option ids are "<id>#<key>", so never rename it
  // once the car is in use.
  id: "TODO_brand_model_engine",
  // Full display name incl. variant, e.g. "BMW X3 M50". With 2+ variants,
  // start it with the model's `model` string: the dropdown label is the name
  // minus that prefix ("M50").
  name: "TODO",
  // Hide from picker/comparison but keep the data.
  disabled: false,
  // € incl. VAT (km-ga): configurator base price of the variant, no options.
  basePrice: 0,
  // € off basePrice from the dealer offer / campaign. 0 if none.
  discount: 0,
  // "ice" | "phev" | "ev". Picks the tax mass threshold (2000 / 2200 / 2400 kg).
  // Fully electric variants are never in one model with ICE or PHEV ones (the
  // iX3 is not an X3): catalogue.test.ts fails on a mix.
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
  // The shared fields below may sit on the model instead; a value here
  // replaces the model's (see modelTemplate).
  baseRate: 0,
  mtpl: 0,
  kasko: 0,
  kaskoOffers: [],
  cropWidth: 100,
  cropAnchor: "left",
  images: {
    required: "/images/cars/TODO/required.webp",
    recommended: "/images/cars/TODO/recommended.webp",
    full: "/images/cars/TODO/full.webp",
  },
  imageSources: {
    required: "https://TODO",
    recommended: "https://TODO",
    full: "https://TODO",
  },
  source: {
    url: "https://TODO",
    retrieved: "YYYY-MM-DD",
    note: "TODO build code, dealer quote no., anything the URL doesn't show",
  },
  // Only the options that differ on this variant, by key.
  options: { exampleKey: exampleOverride, otherKey: "included" },
} satisfies Required<RawVariant>;

export const modelTemplate = {
  // Stable snake_case id, also the file name (catalogue/<brand>/<id>.ts). Must
  // not equal another model's car id: both can name an image folder.
  id: "TODO_model",
  // Brand as shown in the picker; decides the folder (brandSlug).
  brand: "TODO",
  // Shared display name, e.g. "BMW X3"; required with 2+ variants, which then
  // share one picker card with a variant dropdown. Omit on a single-variant
  // model (plain picker card, no model prefix in the comparison).
  model: "TODO",
  // Fields every variant shares. A variant that sets one replaces it
  // wholesale (no deep merge). kasko/kaskoOffers and images/imageSources move
  // as pairs: a variant setting either takes both from the variant.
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
  // On the model, the files live in /images/cars/<modelId>/ and every
  // variant shows them; usually images sit on each variant instead
  // (/images/cars/<carId>/).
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
  // Configurator / price list the figures were read from, and the day.
  source: {
    url: "https://TODO",
    retrieved: "YYYY-MM-DD",
    note: "TODO build code, dealer quote no., anything the URL doesn't show",
  },
  // Keyed option list in display order. The key is permanent: option ids are
  // "<carId>#<key>", and switching variant carries choices by key. Use
  // lowerCamelCase ASCII named after the option (`mSportPro`,
  // `rims21Style1037`); never integer-like, never renamed once released.
  // Reordering or inserting options is safe. `...paintOptions({ ... })` from
  // shared.ts adds the standard BMW-style paint group.
  options: { exampleKey: exampleOption },
  // One entry per engine/trim; car order follows this array.
  variants: [exampleVariant],
} satisfies Required<RawModel>;
