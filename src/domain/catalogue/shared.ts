import type { Car, CarOption, Fuel, Powertrain } from "../types.ts";

// Types for the model files under catalogue/<brand>/<modelId>.ts. A model
// file holds one model's shared option list and its engine/trim variants;
// expand.ts flattens it into Car[] at load, so everything past the catalogue
// keeps working on Car. The types live here, not in cars.ts, because cars.ts
// imports every model file; a model file importing cars.ts back would be an
// import cycle.

/** Only _template.ts still uses these (rewritten as a model template next). */
export type RawCarOption = Omit<CarOption, "id" | "key" | "standard">;

export type RawCar = Omit<Car, "options" | "imageDir"> & {
  options?: RawCarOption[];
};

/** ^[a-z][A-Za-z0-9]*$. Never integer-like: JS orders integer keys first,
 * which would break declaration order. Stable once released: the option id
 * is "<carId>#<key>", and (after #3) shared URLs encode it. */
export type OptionKey = string;

export interface ModelOption<K extends string = string> {
  name: string;
  price: number;
  /** Manufacturer option code (BMW SA-Nr. "337", paint "C7U"). */
  code?: string;
  group?: string;
  required?: boolean;
  recommended?: boolean;
  /** Keys of this model's options bundled into this tier. */
  contains?: K[];
  description?: string;
  section?: string;
}

/** Shorthand overrides: dealer-required on this variant, standard on it
 * (price 0, "Standard" badge), or not offered (hidden). */
export type OptionAvailability = "required" | "included" | "unavailable";

/** Field-wise override; each defined field replaces the model value.
 * `included: true` behaves as "included". Name, group, code, section and
 * contains can't be overridden: a key means one option across the model. */
export interface VariantOptionPatch {
  price?: number;
  required?: boolean;
  included?: boolean;
  recommended?: boolean;
  description?: string;
}

export type VariantOverride = OptionAvailability | VariantOptionPatch;

/** Fields a model may set once for all variants; a variant may override them
 * (wholesale, no deep merge). kasko/kaskoOffers and images/imageSources move
 * as pairs, see expand.ts. */
export type SharedCarFields = Pick<
  Car,
  | "baseRate"
  | "mtpl"
  | "kasko"
  | "kaskoOffers"
  | "cropWidth"
  | "cropAnchor"
  | "images"
  | "imageSources"
  | "source"
>;

export interface RawVariant<K extends string = string>
  extends Partial<SharedCarFields> {
  id: string;
  name: string;
  disabled?: boolean;
  basePrice: number;
  discount: number;
  powertrain: Powertrain;
  fuel: Fuel;
  co2: number;
  mass: number;
  powerKw: number;
  /** How this variant differs from the model's options, by option key. */
  options?: Partial<Record<K, VariantOverride>>;
}

export interface RawModel<K extends string = string>
  extends Partial<SharedCarFields> {
  /** ^[a-z0-9_]+$, also the file name: catalogue/<brand>/<id>.ts. */
  id: string;
  brand: string;
  /** Shared display name ("BMW i3"). Required with 2+ variants. Omitted on a
   * single-variant model, so its Car keeps model: undefined (picker card and
   * comparison caption unchanged). */
  model?: string;
  /** Keyed option list in display order; the key is the stable option id. */
  options?: Record<K, ModelOption<NoInfer<K>>>;
  /** At least one. Car order inside a model follows this array. */
  variants: RawVariant<NoInfer<K>>[];
}

/** Identity at runtime. The generic makes the option keys a literal union, so
 * a typo in a variant override or a `contains` key fails to compile. */
export function defineModel<const K extends string>(
  model: RawModel<K>,
): RawModel<K> {
  return model;
}

export type PaintKey = "customMetallic" | "individual" | "frozenMatt";

interface PaintOpts<E extends PaintKey> {
  exclude?: E[];
  required?: boolean | PaintKey;
}

// Paint options builder — a mutually-exclusive group, keyed for a model's
// `options`. White is the free standard finish (implicit — no entry). Pass
// {required: true} to make Custom metallic the dealer-required floor, or
// {required: "individual"} to require a specific finish. `exclude:
// ["frozenMatt"]` drops finishes the model can't have; to drop one on a
// single variant, mark it "unavailable" there instead.
export function paintOptions<E extends PaintKey = never>(
  opts: PaintOpts<E> = {},
): Omit<Record<PaintKey, ModelOption<never>>, E> {
  const all: Record<PaintKey, ModelOption<never>> = {
    customMetallic: {
      name: "Custom metallic",
      price: 1110,
      group: "paint",
      recommended: true,
    },
    individual: { name: "Individual", price: 2111, group: "paint" },
    frozenMatt: { name: "Frozen (matt)", price: 3110, group: "paint" },
  };
  const exclude: readonly PaintKey[] = opts.exclude ?? [];
  const requiredKey =
    opts.required === true ? "customMetallic" : opts.required || undefined;
  const out: Partial<Record<PaintKey, ModelOption<never>>> = {};
  for (const key of Object.keys(all) as PaintKey[]) {
    if (exclude.includes(key)) continue;
    out[key] =
      key === requiredKey ? { ...all[key], required: true } : { ...all[key] };
  }
  return out as Omit<Record<PaintKey, ModelOption<never>>, E>;
}
