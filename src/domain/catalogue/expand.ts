// Flattens a model file (shared.ts RawModel) into the Car[] the rest of the
// app works on. Pure; cars.ts runs it once per model at load.
import type { Car, CarOption } from "../types.ts";
import type {
  ModelOption,
  RawModel,
  RawVariant,
  VariantOverride,
} from "./shared.ts";

/** Option id for a model option key on one car. Every key list that ends up
 * on a CarOption (today `contains`) resolves through here. */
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
  setDefined(w, "code", option.code);
  setDefined(w, "group", option.group);
  if (option.required) out.required = true;
  if (option.recommended) out.recommended = true;
  if (option.contains !== undefined) {
    // An option the variant doesn't offer can't be bundled on it either.
    out.contains = option.contains
      .filter((k) => !unavailable.has(k))
      .map((k) => keyToId(carId, k));
  }
  setDefined(w, "description", option.description);
  setDefined(w, "section", option.section);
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
    included = override.included === true;
  }
  if (included) {
    // price 0 is what locks it on (options.ts isStructurallyLocked, the
    // presets); `standard` only changes the label.
    out.price = 0;
    out.standard = true;
    delete out.required;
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
    const unavailable = new Set(
      Object.keys(overrides).filter((k) => overrides[k] === "unavailable"),
    );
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
