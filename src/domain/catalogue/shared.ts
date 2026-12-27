import type { Car, Fuel, Powertrain, PriceSource } from "../types.ts";

// Types for the model files under catalogue/<brand>/<modelId>.ts. A model
// file holds one model's shared option list and its engine/trim variants;
// expand.ts flattens it into Car[] at load, so everything past the catalogue
// keeps working on Car. The types live here, not in cars.ts, because cars.ts
// imports every model file; a model file importing cars.ts back would be an
// import cycle.

/** ^[a-z][A-Za-z0-9]*$. Never integer-like: JS orders integer keys first,
 * which would break declaration order. Stable once released: the option id
 * is "<carId>#<key>", and (after #3) shared URLs encode it. */
export type OptionKey = string;

/** A price while another option is fitted: a bare number inherits the
 * option's priceSource. */
export type ConditionalModelPrice =
  | number
  | { price: number; priceSource: PriceSource };
export interface ModelOption<K extends string = string> {
  name: string;
  price: number;
  /** Manufacturer option code (BMW SA-Nr. "337", paint "C7U"). Unique per
   * model. */
  code?: string;
  group?: string;
  required?: boolean;
  recommended?: boolean;
  /** Keys of this model's options bundled into this tier. */
  contains?: K[];
  description?: string;
  section?: string;
  /** Where `price` came from (#36). "de-converted" shows an "Est." badge. */
  priceSource?: PriceSource;
  /** Price while the keyed option is fitted ("In Verbindung mit M
   * Sportpaket 100,–"). The lowest matching price wins. */
  priceWith?: Partial<Record<K, ConditionalModelPrice>>;
  /** Free (price 0) while any of these is fitted; not fitted automatically,
   * unlike `contains`. */
  includedWith?: K[];
  /** Flat list: any one of these keys ("Nur in Verbindung mit M Sportpaket
   * oder M Sportpaket Pro"). List of lists: each inner list needs one ("… M
   * Sportpaket, M Sportpaket Pro und Adaptives M Fahrwerk"). */
  requires?: K[] | K[][];
  /** Keys that can't be fitted together with this one (checked both ways). */
  excludes?: K[];
  /** Curation (#36): hide the option on every variant without deleting its
   * key, so its id stays reserved. Same effect as "unavailable" on each
   * variant. */
  hidden?: true;
}

/** Shorthand overrides: dealer-required on this variant, standard on it
 * (price 0, "Standard" badge), or not offered (hidden). */
export type OptionAvailability = "required" | "included" | "unavailable";

/** Field-wise override; each defined field replaces the model value
 * (priceWith / includedWith wholesale). `included: true` behaves as
 * "included". Name, group, code, section, contains, requires and excludes
 * can't be overridden: a key means one option across the model. A variant
 * that can't satisfy a rule marks the option "unavailable". */
export interface VariantOptionPatch<K extends string = string> {
  price?: number;
  required?: boolean;
  included?: boolean;
  recommended?: boolean;
  description?: string;
  priceSource?: PriceSource;
  priceWith?: Partial<Record<K, ConditionalModelPrice>>;
  includedWith?: K[];
}
export type VariantOverride<K extends string = string> =
  | OptionAvailability
  | VariantOptionPatch<K>;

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
  options?: Partial<Record<K, VariantOverride<K>>>;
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
