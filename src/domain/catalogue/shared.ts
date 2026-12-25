import type { Car, CarOption } from "../types.ts";

// Car files declare options WITHOUT an id; the id-assignment loop in
// domain/cars.ts stamps a stable "<carId>#<index>" onto each one, producing
// the fully-typed Car[] it exports. RawCar/RawCarOption model that pre-id
// input shape. They live here, not in cars.ts, because cars.ts imports every
// car file; a car file importing cars.ts back would be an import cycle.
export type RawCarOption = Omit<CarOption, "id">;
export type RawCar = Omit<Car, "options"> & { options?: RawCarOption[] };

interface PaintOpts {
  exclude?: string[];
  required?: boolean | string;
}

// Paint options builder — a mutually-exclusive group. White is the free
// standard finish (implicit — no entry). Pass {required: true} to make
// Custom metallic the dealer-required floor, or {required: "Individual"}
// to require a specific finish. `exclude: ["Frozen (matt)"]` drops
// finishes a car can't have.
export function paintOptions(opts: PaintOpts = {}): RawCarOption[] {
  opts = opts || {};
  const exclude = opts.exclude || [];
  const list: RawCarOption[] = [
    {
      name: "Custom metallic",
      price: 1110,
      group: "paint",
      recommended: true,
    },
    { name: "Individual", price: 2111, group: "paint" },
    { name: "Frozen (matt)", price: 3110, group: "paint" },
  ]
    .filter((o) => !exclude.includes(o.name))
    .map((o) => Object.assign({}, o));
  if (opts.required) {
    const name = opts.required === true ? "Custom metallic" : opts.required;
    const target = list.find((o) => o.name === name);
    if (target) target.required = true;
  }
  return list;
}
