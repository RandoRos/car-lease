import type { CarOption, Preset } from "./types.ts";

const isLocked = (option: CarOption): boolean =>
  !!option.required || option.price === 0;

export const presets: Preset[] = [
  {
    id: "required",
    label: "Required minimum",
    includes: (option) => isLocked(option),
  },
  {
    id: "recommended",
    label: "Recommended",
    includes: (option) => isLocked(option) || !!option.recommended,
  },
  {
    id: "full",
    label: "Fully kitted",
    includes: () => true,
    groupPick: "last",
  },
];
