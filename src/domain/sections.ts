import type { Car, CarOption } from "./types.ts";

export const groupLabels: Record<string, string> = {
  rims: "Veljed",
  paint: "Värv",
  interior: "Interjöör",
  mbPackage: "Varustuspakett",
  bmwPackage: "Varustuspakett",
  teslaVersion: "Versioon",
  steeringWheel: "Rool",
  seats: "Istmed",
};

export const groupDefaultLabels: Record<string, string> = {
  paint: "Default (white)",
  mbPackage: "Advanced (standard)",
  // M Sport is dealer-required (discount depends on it), so "none" never shows.
  bmwPackage: "M Sport (standard)",
  teslaVersion: "Long Range RWD (standard)",
  steeringWheel: "Standardrool",
  seats: "Standardistmed",
};

export interface OptionSection {
  id: string;
  label: string;
  sublabel: string;
  groups?: string[];
  match?: (option: CarOption) => boolean;
}

// Option sections, in display order. A row lands in the first section whose
// match returns true; `extras` has no match so catches leftovers.
export const optionSections: OptionSection[] = [
  {
    id: "appearance",
    label: "Värv & veljed ja sisu",
    sublabel: "Colour and wheels",
    groups: ["paint", "rims", "interior", "steeringWheel", "seats"],
  },
  {
    id: "packages",
    label: "Paketid",
    sublabel: "Equipment bundles",
    groups: ["mbPackage", "bmwPackage", "teslaVersion"],
    match: (option) => /pakett|package/i.test(option.name),
  },
  {
    id: "extras",
    label: "Lisavarustus",
    sublabel: "Additional options",
  },
];

// --- Section bucketing (was in js/lib/options.js) ---------------------------

export type OptionRow =
  | { type: "option"; key: string; option: CarOption }
  | {
      type: "group";
      key: string;
      group: string;
      label: string;
      defaultLabel: string;
      required: boolean;
      options: CarOption[];
    };

export interface SectionWithRows extends OptionSection {
  rows: OptionRow[];
}

// Bucket a car's options into rows: standalone options + one row per group.
export function buildOptionRows(car: Car): OptionRow[] {
  const rows: OptionRow[] = [];
  const seenGroups = new Set<string>();
  for (const option of car.options || []) {
    if (!option.group) {
      rows.push({ type: "option", key: option.id, option });
      continue;
    }
    if (seenGroups.has(option.group)) continue;
    seenGroups.add(option.group);
    const groupOptions = (car.options || []).filter(
      (o) => o.group === option.group,
    );
    rows.push({
      type: "group",
      key: "group:" + option.group,
      group: option.group,
      label: groupLabels[option.group] || option.group,
      defaultLabel: groupDefaultLabels[option.group] || "Default",
      required: groupOptions.some((o) => o.required),
      options: groupOptions,
    });
  }
  return rows;
}

function sectionIdForRow(
  row: OptionRow,
  sections: OptionSection[],
): string | null {
  const explicit =
    row.type === "group"
      ? (row.options.find((o) => o.section) || {}).section
      : row.option.section;
  if (explicit) return explicit;
  if (row.type === "group") {
    const byGroup = sections.find((s) => (s.groups || []).includes(row.group));
    if (byGroup) return byGroup.id;
  } else {
    const byMatch = sections.find((s) => s.match && s.match(row.option));
    if (byMatch) return byMatch.id;
  }
  const fallback = sections.find(
    (s) => !s.match && !(s.groups && s.groups.length),
  );
  return fallback ? fallback.id : null;
}

export function optionSectionRows(
  car: Car,
  sections: OptionSection[] = optionSections,
): SectionWithRows[] {
  const rows = buildOptionRows(car);
  return sections
    .map((section) => ({
      ...section,
      rows: rows.filter((row) => sectionIdForRow(row, sections) === section.id),
    }))
    .filter((section) => section.rows.length > 0);
}
