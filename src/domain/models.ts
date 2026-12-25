// Model grouping: cars that share `brand` + `model` are engine/trim variants
// of one model and share one picker card with a variant dropdown (#8). Each
// variant stays a full Car, so tax, insurance, rates and options remain per
// variant; this module only decides grouping, order and what carries over
// when the user switches between variants.
import type { Car, CarOption } from "./types.ts";
import { isStructurallyLocked, optionsForPreset } from "./options.ts";
import { presets } from "./presets.ts";
import { discountedBase } from "./pricing.ts";
import { formatEUR } from "./format.ts";
import { fuelInfo } from "./fuels.ts";

export interface CarModel {
  /** brand + model, or "car:<id>" for an untagged car. */
  key: string;
  brand: string;
  /** car.model, or car.name for an untagged car. */
  label: string;
  /** Active variants, cheapest first (basePrice − discount); ties keep
   * catalogue order. Never empty. */
  variants: Car[];
}

// NUL can't appear in a typed model name, so "BMW" + "X3" never collides
// with another brand's model string.
export function modelKey(car: Car): string {
  return car.model ? car.brand + "\u0000" + car.model : "car:" + car.id;
}

/** Two different cars tagged as variants of the same model. */
export function isSiblingVariant(a: Car, b: Car): boolean {
  return (
    a.id !== b.id && !!a.model && !!b.model && modelKey(a) === modelKey(b)
  );
}

/** Groups cars into models. Disabled cars are dropped, so a model shows only
 * its active variants. A model sits where its first active variant sits in
 * `list` (the ordered catalogue), which keeps cars.ts in charge of order. */
export function modelsFor(list: readonly Car[]): CarModel[] {
  const models: CarModel[] = [];
  const byKey = new Map<string, CarModel>();
  for (const car of list) {
    if (car.disabled) continue;
    const key = modelKey(car);
    let model = byKey.get(key);
    if (!model) {
      model = {
        key,
        brand: car.brand,
        label: car.model || car.name,
        variants: [],
      };
      byKey.set(key, model);
      models.push(model);
    }
    model.variants.push(car);
  }
  // Array.prototype.sort is stable, so equal prices keep catalogue order.
  for (const model of models) {
    model.variants.sort((a, b) => discountedBase(a) - discountedBase(b));
  }
  return models;
}

/** Models pulled together by brand at the brand's first appearance (the
 * catalogue isn't brand-contiguous: the X5 comes after the GLC). */
export function modelsByBrand(
  models: readonly CarModel[],
): { brand: string; models: CarModel[] }[] {
  const groups: { brand: string; models: CarModel[] }[] = [];
  for (const model of models) {
    let group = groups.find((g) => g.brand === model.brand);
    if (!group) {
      group = { brand: model.brand, models: [] };
      groups.push(group);
    }
    group.models.push(model);
  }
  return groups;
}

/** "BMW X3 M50" with model "BMW X3" → "M50". Falls back to the full name
 * when the name doesn't start with the model. */
export function variantLabel(car: Car): string {
  const prefix = car.model ? car.model + " " : "";
  if (prefix && car.name.startsWith(prefix)) {
    const rest = car.name.slice(prefix.length).trim();
    if (rest) return rest;
  }
  return car.name;
}

/** One line per variant in the dropdown, e.g.
 * "M50 · 69 790,00 € · 293 kW · Petrol". A native <option> holds text only,
 * so the fuel is spelled out instead of the badge. Name and price come first
 * because the closed select on a narrow card clips the tail, and the card
 * already shows kW and fuel for the shown variant. */
export function variantOptionLabel(car: Car): string {
  const kw = car.powerKw ? car.powerKw + " kW" : "—";
  return [
    variantLabel(car),
    formatEUR(discountedBase(car)),
    kw,
    fuelInfo(car).label,
  ].join(" · ");
}

/** The variant a model card shows: the selected car if it is one of the
 * model's variants, otherwise the cheapest. */
export function shownVariant(model: CarModel, selectedCarId: string): Car {
  return (
    model.variants.find((c) => c.id === selectedCarId) || model.variants[0]
  );
}

const requiredPreset = presets.find((p) => p.id === "required")!;

function requiredIds(car: Car): Set<string> {
  return new Set(optionsForPreset(car, requiredPreset).map((o) => o.id));
}

/** Option selection after switching from variant `from` to sibling `to`.
 *
 * Starts from `to`'s required preset, then carries the user's own choices on
 * `from` across by option name:
 *  - options that were locked on `from` (required or €0) aren't the user's
 *    choice, so they aren't carried; they'd add cost the user never picked;
 *  - a name that is locked on `to` is already on there;
 *  - a name `to` doesn't list (standard on a stronger variant) is dropped;
 *  - a grouped option replaces `to`'s required pick in that group;
 *  - a name bundled by a tier selected on `to` stays selected and is priced
 *    by containedByMap / totalOptionsPrice like any bundled option, so it
 *    shows "Sisaldub" and isn't charged twice.
 * Duplicate names map by occurrence (2nd → 2nd, else the first). The result
 * only holds ids of `to`'s options. */
export function carryOverSelection(
  from: Car,
  to: Car,
  selectedIds: ReadonlySet<string>,
): Set<string> {
  const result = requiredIds(to);
  const fromOptions = from.options || [];
  const toOptions = to.options || [];
  fromOptions.forEach((option, index) => {
    if (!selectedIds.has(option.id) || isStructurallyLocked(option)) return;
    const occurrence = fromOptions
      .slice(0, index)
      .filter((o) => o.name === option.name).length;
    const candidates = toOptions.filter((o) => o.name === option.name);
    const target: CarOption | undefined =
      candidates[occurrence] || candidates[0];
    if (!target || isStructurallyLocked(target)) return;
    if (target.group) {
      for (const o of toOptions) if (o.group === target.group) result.delete(o.id);
    }
    result.add(target.id);
  });
  return result;
}

/** Option selection after `selectCar`: sibling variants carry choices over;
 * any other switch (including re-selecting the same car) starts from the
 * required preset, as before #8. */
export function selectionAfterCarSwitch(
  from: Car,
  to: Car,
  selectedIds: ReadonlySet<string>,
): Set<string> {
  return isSiblingVariant(from, to)
    ? carryOverSelection(from, to, selectedIds)
    : requiredIds(to);
}
