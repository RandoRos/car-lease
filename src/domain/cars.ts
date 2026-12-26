import type { Car, CarOption } from "./types.ts";
import type { RawCar } from "./catalogue/shared.ts";
import bmw_x5_40 from "./catalogue/bmw/bmw_x5_40.ts";
import bmw_530e from "./catalogue/bmw/bmw_530e.ts";
import i3_40 from "./catalogue/bmw/i3_40.ts";
import i3_50 from "./catalogue/bmw/i3_50.ts";
import ix3_40 from "./catalogue/bmw/ix3_40.ts";
import x3_30e from "./catalogue/bmw/x3_30e.ts";
import x3_m50 from "./catalogue/bmw/x3_m50.ts";
import mb_glc_300_eq from "./catalogue/mercedes-benz/mb_glc_300_eq.ts";
import polestar_4_coupe from "./catalogue/polestar/polestar_4_coupe.ts";
import tesla_model_y from "./catalogue/tesla/tesla_model_y.ts";

// One file per car lives under catalogue/<brand>/<carId>.ts. This list is the
// only place that decides order: it drives the model picker, the brand
// sections and the default car (activeCars[0]). Insert a new car where it
// should appear; catalogue.test.ts fails if a car file is missing from here.
const carsData: RawCar[] = [
  // The X3 pair is disabled (#34), so the iX3 40 is the default car
  // (activeCars[0], owner's choice on #35). The variant dropdown sorts by
  // price, so the X3 30e would list before the M50 there.
  x3_m50,
  x3_30e,
  ix3_40,
  i3_40,
  i3_50,
  bmw_530e,
  mb_glc_300_eq,
  bmw_x5_40,
  tesla_model_y,
  polestar_4_coupe,
];

// Assign a stable per-car id to every option so selection can be tracked
// by id (Set<string>) instead of object reference. Stamping the id and key is
// what turns each RawCarOption into a complete CarOption, so the cast to
// Car[] is valid exactly after this loop runs. Until the cars move to model
// files (#35) the key is the list index.
for (const car of carsData) {
  if (!car.options) continue;
  car.options.forEach((option, index) => {
    (option as CarOption).key = String(index);
    (option as CarOption).id = car.id + "#" + index;
  });
  // Car files still list `contains` by name; CarOption holds ids. An unknown
  // name is kept as is, so contains-exists reports it.
  const idByName = new Map<string, string>();
  for (const option of car.options as CarOption[]) {
    if (!idByName.has(option.name)) idByName.set(option.name, option.id);
  }
  for (const option of car.options) {
    if (option.contains)
      option.contains = option.contains.map((n) => idByName.get(n) ?? n);
  }
}

export const cars: Car[] = carsData as Car[];

/** Cars shown in the picker and comparison — everything not flagged
 * `disabled`. A disabled car keeps its data (so it's easy to re-enable) but
 * never appears in the UI or the comparison ranking. */
export const activeCars: Car[] = cars.filter((car) => !car.disabled);
