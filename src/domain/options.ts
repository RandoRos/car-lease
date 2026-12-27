import type { Car, CarOption, Preset } from "./types.ts";
import {
  applyGroupPick,
  effectivePrice,
  normalizeSelection,
  viewOf,
} from "./rules.ts";
// Options locked on: dealer-required or included with the model (price 0).
// Always selected & disabled. This is the "structural" lock — bundled-by-a-
// tier locking is decided at render time (see components).
export function isStructurallyLocked(option: CarOption): boolean {
  return !!option.required || option.price === 0;
}
// The options a preset names: those it includes, at most one per
// mutually-exclusive group (groupPick="last" keeps the last item).
function presetCandidates(car: Car, preset: Preset): CarOption[] {
  const candidates = (car.options || []).filter(preset.includes);
  const pickLast = preset.groupPick === "last";
  const keepForGroup: Record<string, CarOption> = {};
  for (const option of candidates) {
    if (!option.group) continue;
    if (pickLast || !(option.group in keepForGroup)) {
      keepForGroup[option.group] = option;
    }
  }
  return candidates.filter(
    (option) => !option.group || keepForGroup[option.group] === option,
  );
}
// Options a preset selects for a given car: its candidates, repaired by the
// option rules (rules.ts normalizeSelection), so a preset is always a valid
// selection. For a car without rules that repair changes nothing. With
// groupPick="last", a group whose top item had to go (an unmet requirement)
// gets the highest item that fits without taking anything else out.
export function optionsForPreset(car: Car, preset: Preset): CarOption[] {
  const candidates = presetCandidates(car, preset);
  let ids = normalizeSelection(car, candidates.map((o) => o.id)).ids;
  if (preset.groupPick === "last") {
    const options = car.options || [];
    const lost = candidates.filter((o) => o.group && !ids.has(o.id));
    for (const gone of lost) {
      const fitted = viewOf(car, ids).fitted;
      const group = gone.group!;
      if (options.some((o) => o.group === group && fitted.has(o.id))) continue;
      const tries = options.filter((o) => o.group === group && o !== gone);
      for (const option of tries.reverse()) {
        const next = applyGroupPick(car, ids, group, option.id);
        if (next.ids.has(option.id) && next.change.removed.length === 0) {
          ids = next.ids;
          break;
        }
      }
    }
  }
  return (car.options || []).filter((o) => ids.has(o.id));
}
// Options price for a car at a given preset, mirroring live selection logic.
export function optionsPriceFor(car: Car, preset: Preset): number {
  return totalOptionsPrice(car, optionsForPreset(car, preset));
}
// Map of option id -> name of the selected tier that bundles it. A pick in
// the same group replaces a tier's content (rules.ts viewOf).
export function containedByMap(
  car: Car,
  selectedOptions: CarOption[],
): Record<string, string> {
  const view = viewOf(car, new Set(selectedOptions.map((o) => o.id)));
  const byId = new Map((car.options || []).map((o) => [o.id, o]));
  const map: Record<string, string> = {};
  for (const [id, tier] of view.containedBy) map[id] = byId.get(tier)!.name;
  return map;
}
// Sum of the effective prices of the selected options (rules.ts
// effectivePrice): bundled options cost nothing, package-dependent prices
// apply while their package is fitted.
export function totalOptionsPrice(
  car: Car,
  selectedOptions: CarOption[],
): number {
  const view = viewOf(car, new Set(selectedOptions.map((o) => o.id)));
  return selectedOptions.reduce(
    (sum, option) => sum + effectivePrice(option, view).price,
    0,
  );
}
// Which preset (if any) matches the current selection exactly (by option ids).
export function activePreset(
  car: Car,
  selectedIds: Set<string>,
  presets: Preset[],
): string | null {
  const match = presets.find((preset) => {
    const expectedIds = optionsForPreset(car, preset).map((o) => o.id);
    if (expectedIds.length !== selectedIds.size) return false;
    return expectedIds.every((id) => selectedIds.has(id));
  });
  return match ? match.id : null;
}
