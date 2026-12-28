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
import {
  normalizeSelection,
  viewOf,
  type SelectionChange,
  type SelectionResult,
} from "./rules.ts";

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

/** A picker card title: `name` in the title weight, `variant` (if any) after
 * it in a lighter weight, so the model still reads as the group (#30). */
export interface CardTitle {
  name: string;
  variant?: string;
}

/** Title for the card showing `car` of `model`: "BMW i3" + "40 xDrive" on a
 * multi-variant card, the full car name on a single-variant one. A variant
 * whose name doesn't start with the model shows its full name alone, since
 * "BMW X3" + "X3 M50" would repeat the model. */
export function cardTitle(model: CarModel, car: Car): CardTitle {
  if (model.variants.length < 2) return { name: car.name };
  const variant = variantLabel(car);
  return variant === car.name ? { name: car.name } : { name: model.label, variant };
}

/** One line per variant in the dropdown, e.g. "M50 · 69 790,00 €". Only name
 * and price, because the closed select on a narrow card clipped anything
 * longer (#30); the card line already shows kW and fuel for the shown
 * variant. */
export function variantOptionLabel(car: Car): string {
  return variantLabel(car) + " · " + formatEUR(discountedBase(car));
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
 * `from` across by option key (variants of one model file share keys):
 *  - options that were locked on `from` (required or €0) aren't the user's
 *    choice, so they aren't carried; they'd add cost the user never picked;
 *  - a key that is locked on `to` (required, or "included" there) is
 *    already on;
 *  - a key `to` doesn't list ("unavailable" there) is dropped;
 *  - a grouped option replaces `to`'s required pick in that group;
 *  - a key bundled by a tier selected on `to` stays selected and is priced
 *    by containedByMap / totalOptionsPrice like any bundled option, so it
 *    shows "Sisaldub" and isn't charged twice.
 * Then the option rules repair the result on `to` (rules.ts): a carried pick
 * whose requirement `to` lacks is dropped and reported in `change`.
 * Names play no part, so two options sharing a name stay apart. The result
 * only holds ids of `to`'s options. */
export function carryOverWithChange(
  from: Car,
  to: Car,
  selectedIds: ReadonlySet<string>,
): SelectionResult {
  const result = requiredIds(to);
  const carried = new Set<string>();
  const toOptions = to.options || [];
  const byKey = new Map(toOptions.map((o) => [o.key, o]));
  for (const option of from.options || []) {
    if (!selectedIds.has(option.id) || isStructurallyLocked(option)) continue;
    const target: CarOption | undefined = byKey.get(option.key);
    if (!target || isStructurallyLocked(target)) continue;
    if (target.group) {
      for (const o of toOptions) if (o.group === target.group) result.delete(o.id);
    }
    result.add(target.id);
    carried.add(target.id);
  }
  const norm = normalizeSelection(to, result);
  const byId = new Map(toOptions.map((o) => [o.id, o]));
  const removed: SelectionChange["removed"] = [];
  for (const id of carried) {
    const reason = norm.removed.get(id);
    if (!norm.ids.has(id) && reason) removed.push({ id, reason });
  }
  const groups = new Set(removed.map((r) => byId.get(r.id)?.group));
  const added = [...viewOf(to, norm.ids).fitted]
    .filter((id) => !carried.has(id) && groups.has(byId.get(id)?.group))
    .filter((id) => byId.get(id)?.group !== undefined)
    .map((id) => ({ id }));
  return { ids: norm.ids, change: { removed, added } };
}
/** carryOverWithChange without the change report. */
export function carryOverSelection(
  from: Car,
  to: Car,
  selectedIds: ReadonlySet<string>,
): Set<string> {
  return carryOverWithChange(from, to, selectedIds).ids;
}
/** Option selection after `selectCar`: sibling variants carry choices over;
 * any other switch (including re-selecting the same car) starts from the
 * required preset, as before #8. */
export function selectionAfterCarSwitch(
  from: Car,
  to: Car,
  selectedIds: ReadonlySet<string>,
): Set<string> {
  return selectionAfterCarSwitchWithChange(from, to, selectedIds).ids;
}
/** selectionAfterCarSwitch plus what the rules took out of the carried
 * choices, for the swap notice. */
export function selectionAfterCarSwitchWithChange(
  from: Car,
  to: Car,
  selectedIds: ReadonlySet<string>,
): SelectionResult {
  return isSiblingVariant(from, to)
    ? carryOverWithChange(from, to, selectedIds)
    : { ids: requiredIds(to), change: { removed: [], added: [] } };
}
