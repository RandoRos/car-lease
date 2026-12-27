// Flattens a model file (shared.ts RawModel) into the Car[] the rest of the
// app works on. Pure; cars.ts runs it once per model at load.
import type { Car, CarOption, ConditionalPrice } from "../types.ts";
import type {
  ConditionalModelPrice,
  ModelOption,
  RawModel,
  RawVariant,
  VariantOverride,
} from "./shared.ts";

/** Option id for a model option key on one car. Every key list that ends up
 * on a CarOption (contains, requires, excludes, priceWith, includedWith)
 * resolves through here. */
export function keyToId(carId: string, key: string): string {
  return carId + "#" + key;
}

// Inherited one by one. kasko/kaskoOffers and images/imageSources are pairs
// and handled below.
const SINGLE_FIELDS = [
  "baseRate",
  "mtpl",
  "cropWidth",
  "cropAnchor",
  "source",
] as const;

type Writable = Record<string, unknown>;

function setDefined(target: Writable, key: string, value: unknown): void {
  if (value !== undefined) target[key] = value;
}

/** Clauses of a model `requires`: a flat key list is one any-of clause. */
export function requiresClauses(
  requires: readonly string[] | readonly (readonly string[])[] | undefined,
): string[][] {
  if (requires === undefined || requires.length === 0) return [];
  return Array.isArray(requires[0])
    ? (requires as readonly (readonly string[])[]).map((c) => [...c])
    : [[...(requires as readonly string[])]];
}
function conditionalPrices(
  carId: string,
  priceWith: Partial<Record<string, ConditionalModelPrice>>,
  unavailable: ReadonlySet<string>,
): ConditionalPrice[] {
  const out: ConditionalPrice[] = [];
  for (const [key, value] of Object.entries(priceWith)) {
    if (value === undefined || unavailable.has(key)) continue;
    const entry: ConditionalPrice =
      typeof value === "number"
        ? { id: keyToId(carId, key), price: value }
        : {
            id: keyToId(carId, key),
            price: value.price,
            priceSource: value.priceSource,
          };
    out.push(entry);
  }
  return out;
}
function expandOption(
  carId: string,
  key: string,
  option: ModelOption,
  override: VariantOverride | undefined,
  unavailable: ReadonlySet<string>,
): CarOption {
  const out: CarOption = {
    id: keyToId(carId, key),
    key,
    name: option.name,
    price: option.price,
  };
  const w = out as unknown as Writable;
  // An option the variant doesn't offer can't be bundled, required, excluded
  // or price-linked on it either.
  const ids = (keys: readonly string[]) =>
    keys.filter((k) => !unavailable.has(k)).map((k) => keyToId(carId, k));
  setDefined(w, "code", option.code);
  setDefined(w, "group", option.group);
  if (option.required) out.required = true;
  if (option.recommended) out.recommended = true;
  if (option.contains !== undefined) out.contains = ids(option.contains);
  setDefined(w, "description", option.description);
  setDefined(w, "section", option.section);
  setDefined(w, "priceSource", option.priceSource);
  let priceWith = option.priceWith;
  let includedWith = option.includedWith;
  // An emptied clause stays: validateCatalogue reports it (requires-satisfiable)
  // instead of the option silently becoming unconditional.
  const clauses = requiresClauses(option.requires).map(ids);
  if (clauses.length) out.requires = clauses;
  if (option.excludes !== undefined) {
    const ex = ids(option.excludes);
    if (ex.length) out.excludes = ex;
  }
  let included = false;
  if (override === "required") out.required = true;
  else if (override === "included") included = true;
  else if (typeof override === "object" && override !== null) {
    if (override.price !== undefined) out.price = override.price;
    if (override.required === true) out.required = true;
    else if (override.required === false) delete out.required;
    if (override.recommended === true) out.recommended = true;
    else if (override.recommended === false) delete out.recommended;
    if (override.description !== undefined)
      out.description = override.description;
    if (override.priceSource !== undefined)
      out.priceSource = override.priceSource;
    if (override.priceWith !== undefined) priceWith = override.priceWith;
    if (override.includedWith !== undefined)
      includedWith = override.includedWith;
    included = override.included === true;
  }
  if (included) {
    // price 0 is what locks it on (options.ts isStructurallyLocked, the
    // presets); `standard` only changes the label. A standard option has no
    // price to qualify, so the price fields go too.
    out.price = 0;
    out.standard = true;
    delete out.required;
    delete out.priceSource;
    priceWith = undefined;
    includedWith = undefined;
  }
  if (priceWith !== undefined) {
    const list = conditionalPrices(carId, priceWith, unavailable);
    if (list.length) out.priceWith = list;
  }
  if (includedWith !== undefined) {
    const list = ids(includedWith);
    if (list.length) out.includedWith = list;
  }
  return out;
}
function expandVariant(model: RawModel, variant: RawVariant): Car {
  const car: Car = {
    id: variant.id,
    brand: model.brand,
    name: variant.name,
    basePrice: variant.basePrice,
    discount: variant.discount,
    powertrain: variant.powertrain,
    fuel: variant.fuel,
    co2: variant.co2,
    mass: variant.mass,
    powerKw: variant.powerKw,
  };
  const w = car as unknown as Writable;
  setDefined(w, "model", model.model);
  setDefined(w, "disabled", variant.disabled);
  for (const field of SINGLE_FIELDS) {
    setDefined(w, field, variant[field] ?? model[field]);
  }
  // A variant's kasko next to an inherited kaskoOffers would be ignored
  // (insurance.ts prefers kaskoOffers), so the pair comes from one place.
  const kaskoFrom =
    variant.kasko !== undefined || variant.kaskoOffers !== undefined
      ? variant
      : model;
  setDefined(w, "kasko", kaskoFrom.kasko);
  setDefined(w, "kaskoOffers", kaskoFrom.kaskoOffers);
  // Same for images: a downloaded image and its source URL travel together.
  const ownImages =
    variant.images !== undefined || variant.imageSources !== undefined;
  const imagesFrom = ownImages ? variant : model;
  setDefined(w, "images", imagesFrom.images);
  setDefined(w, "imageSources", imagesFrom.imageSources);
  if (
    !ownImages &&
    (model.images !== undefined || model.imageSources !== undefined)
  ) {
    car.imageDir = model.id;
  }
  if (model.options !== undefined) {
    const overrides: Partial<Record<string, VariantOverride>> =
      variant.options ?? {};
    // `hidden` (curation) is "unavailable" on every variant.
    const unavailable = new Set([
      ...Object.keys(overrides).filter((k) => overrides[k] === "unavailable"),
      ...Object.entries<ModelOption>(model.options)
        .filter(([, o]) => o.hidden === true)
        .map(([k]) => k),
    ]);
    const options: CarOption[] = [];
    // Object.entries keeps declaration order for non-integer keys, which
    // option-key-format guarantees.
    for (const [key, option] of Object.entries<ModelOption>(model.options)) {
      if (unavailable.has(key)) continue;
      options.push(
        expandOption(variant.id, key, option, overrides[key], unavailable),
      );
    }
    car.options = options;
  }
  return car;
}

/** One Car per variant, in `variants[]` order. */
export function expandModel(model: RawModel): Car[] {
  return model.variants.map((variant) => expandVariant(model, variant));
}
