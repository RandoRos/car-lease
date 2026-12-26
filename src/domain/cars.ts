import type { Car } from "./types.ts";
import type { RawModel } from "./catalogue/shared.ts";
import { expandModel } from "./catalogue/expand.ts";
import series5 from "./catalogue/bmw/5_series.ts";
import i3 from "./catalogue/bmw/i3.ts";
import ix3 from "./catalogue/bmw/ix3.ts";
import x3 from "./catalogue/bmw/x3.ts";
import x5 from "./catalogue/bmw/x5.ts";
import glcEq from "./catalogue/mercedes-benz/glc_eq.ts";
import polestar4 from "./catalogue/polestar/polestar_4.ts";
import modelY from "./catalogue/tesla/model_y.ts";

// One file per model lives under catalogue/<brand>/<modelId>.ts. This list is
// the only place that decides order: car order is model order, then
// `variants[]` order inside a model. It drives the model picker, the brand
// sections and the default car (activeCars[0]). Insert a new model where it
// should appear; catalogue.test.ts fails if a model file is missing from here.
export const catalogueModels: RawModel[] = [
  // The X3 pair is disabled (#34), so the iX3 40 is the default car
  // (activeCars[0], owner's choice on #35). The variant dropdown sorts by
  // price, so the X3 30e would list before the M50 there.
  x3,
  ix3,
  i3,
  series5,
  glcEq,
  x5,
  modelY,
  polestar4,
];

/** Every car (variant) of every model, with option ids "<carId>#<key>". */
export const cars: Car[] = catalogueModels.flatMap(expandModel);

/** Cars shown in the picker and comparison — everything not flagged
 * `disabled`. A disabled car keeps its data (so it's easy to re-enable) but
 * never appears in the UI or the comparison ranking. */
export const activeCars: Car[] = cars.filter((car) => !car.disabled);
