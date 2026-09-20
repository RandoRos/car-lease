import type { Car, CarOption, Preset } from "./types.ts";

// Options locked on: dealer-required or included with the model (price 0).
// Always selected & disabled. This is the "structural" lock — bundled-by-a-
// tier locking is decided at render time (see components).
export function isStructurallyLocked(option: CarOption): boolean {
  return !!option.required || option.price === 0;
}

// Options a preset selects for a given car, keeping at most one per
// mutually-exclusive group. groupPick="last" picks the last item.
export function optionsForPreset(car: Car, preset: Preset): CarOption[] {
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

// Options price for a car at a given preset, mirroring live selection logic
// (one pick per group; contains bundles don't double-charge).
export function optionsPriceFor(car: Car, preset: Preset): number {
  const chosen = optionsForPreset(car, preset);
  const contained = new Set<string>();
  for (const o of chosen) for (const n of o.contains || []) contained.add(n);
  return chosen.reduce(
    (sum, o) => (contained.has(o.name) ? sum : sum + o.price),
    0,
  );
}

// Map of option name -> the selected tier that bundles it.
export function containedByMap(
  selectedOptions: CarOption[],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const option of selectedOptions) {
    for (const name of option.contains || []) {
      if (!(name in map)) map[name] = option.name;
    }
  }
  return map;
}

// Sum of prices for selected options, skipping any bundled into another
// selected tier (they're already paid for by that tier).
export function totalOptionsPrice(selectedOptions: CarOption[]): number {
  const containedBy = containedByMap(selectedOptions);
  return selectedOptions.reduce(
    (sum, option) => (option.name in containedBy ? sum : sum + option.price),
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
