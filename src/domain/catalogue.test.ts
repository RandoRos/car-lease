import { describe, expect, it } from "vitest";
import { activeCars, cars } from "./cars.ts";
import {
  pinnedCarOrder,
  pinnedOptions,
} from "./catalogue/__fixtures__/optionIds.ts";
import type { RawCar, RawModel, RawVariant } from "./catalogue/shared.ts";
import {
  type CatalogueContext,
  type ModelContext,
  type Problem,
  type Rule,
  validateCatalogue,
  validateModels,
} from "./catalogue/validate.ts";
import { groupLabels, optionSections } from "./sections.ts";
import type { Car, CarOption } from "./types.ts";

describe("pinned catalogue order and option ids", () => {
  // Inserted cars are fine; the pinned ones must keep their relative order.
  it("keeps the pinned cars in the same relative order", () => {
    const pinned = new Set(pinnedCarOrder);
    expect(cars.map((c) => c.id).filter((id) => pinned.has(id))).toEqual(
      pinnedCarOrder,
    );
  });

  // The owner picked the iX3 40 as the default on #35 after #34 disabled the
  // X3. It is already the first active car, so no model moved for it.
  it("keeps ix3_40 as the default (first active) car", () => {
    expect(activeCars[0].id).toBe("ix3_40");
  });

  // Appended options are fine; every pinned id must still name the same option.
  it("keeps every pinned option id pointing at the same option name", () => {
    const nameById = new Map(
      cars.flatMap((c) => (c.options ?? []).map((o) => [o.id, o.name])),
    );
    expect(
      pinnedOptions.map(({ id }) => ({ id, name: nameById.get(id) })),
    ).toEqual(pinnedOptions);
  });
});

// --- Real catalogue ---------------------------------------------------------

// Vite resolves these globs at transform time; only the keys (paths) of the
// public/ glob are used, nothing under public/ is imported.
const publicFiles = new Set(
  Object.keys(import.meta.glob("/public/**/*")).map((p) =>
    p.slice("/public".length),
  ),
);
// Car files are catalogue/<brand>/<carId>.ts. _template.ts, shared.ts and
// validate.ts sit one level up; "_" folders (fixtures) hold no cars.
const carModules = import.meta.glob<RawCar>(
  ["./catalogue/*/*.ts", "!./catalogue/_*/**"],
  { eager: true, import: "default" },
);
const carFiles = Object.entries(carModules).map(([path, car]) => ({
  path: path.slice("./catalogue/".length),
  car,
}));

const today = new Date().toISOString().slice(0, 10);

const realCtx: CatalogueContext = {
  groupLabels,
  sections: optionSections,
  publicFiles,
  carFiles,
  today,
};

interface KnownIssue {
  rule: Rule;
  carId: string;
  path: string;
  /** Issue that will fix it. */
  ref: string;
  why: string;
}

// Problems in today's data that need values from the owner. Each one shows as
// a todo. Remove the entry in the PR that fixes it: a stale entry fails the
// test, so this list can't rot. Never "fix" an entry by inventing a value.
const KNOWN_ISSUES: KnownIssue[] = [
  {
    rule: "local-image-exists",
    carId: "bmw_x5_40",
    path: "images.recommended",
    ref: "#11",
    why: "/images/bmw_x5_30d-recommended.jpg is not in public/",
  },
  {
    rule: "local-image-exists",
    carId: "bmw_x5_40",
    path: "images.full",
    ref: "#11",
    why: "/images/bmw_x5_50e-full.jpg is not in public/",
  },
  {
    rule: "unique-option-name",
    carId: "x3_m50",
    path: "options[8].name",
    ref: "#9 (owner to decide)",
    why: 'two rims named "21" M kergmetallveljed Star-spoke style 1037 M" at 1260 € and 1779 €',
  },
];

const matches = (p: Problem, k: KnownIssue) =>
  p.rule === k.rule && p.carId === k.carId && p.path === k.path;

describe("catalogue validation (real data)", () => {
  const problems = validateCatalogue(cars, realCtx);

  it("finds the car files on disk", () => {
    expect(carFiles.length).toBe(cars.length);
  });

  it("has no problems besides KNOWN_ISSUES", () => {
    const unexpected = problems.filter(
      (p) => !KNOWN_ISSUES.some((k) => matches(p, k)),
    );
    expect(
      unexpected.map((p) => `[${p.rule}] ${p.carId}.${p.path}: ${p.message}`),
    ).toEqual([]);
  });

  it("has no stale KNOWN_ISSUES entries", () => {
    const stale = KNOWN_ISSUES.filter(
      (k) => !problems.some((p) => matches(p, k)),
    );
    expect(
      stale.map(
        (k) => `${k.rule} ${k.carId}.${k.path} no longer reproduces; remove it`,
      ),
    ).toEqual([]);
  });

  for (const k of KNOWN_ISSUES) {
    it.todo(`TODO ${k.ref}: [${k.rule}] ${k.carId}.${k.path}: ${k.why}`);
  }
});

// --- Each rule fires on a deliberately broken synthetic car -----------------

function makeCar(id: string, patch: Partial<Car> = {}): Car {
  return {
    id,
    brand: "Test Brand",
    name: "Test " + id,
    basePrice: 50000,
    discount: 1000,
    powertrain: "ice",
    fuel: "petrol",
    co2: 150,
    mass: 2200,
    powerKw: 200,
    baseRate: 1.5,
    mtpl: 100,
    kasko: 50,
    images: {
      required: `/images/cars/${id}/required.webp`,
      full: `/images/${id}.jpg`,
    },
    imageSources: { required: `https://img.example/${id}/req.jpg` },
    options: [
      { id: `${id}#0`, key: "0", name: "Paint A", price: 1000, group: "paint" },
      { id: `${id}#1`, key: "1", name: "Paint B", price: 2000, group: "paint" },
      { id: `${id}#2`, key: "2", name: "Pack", price: 3000, contains: [`${id}#3`] },
      { id: `${id}#3`, key: "3", name: "Extra", price: 500 },
    ],
    ...patch,
  };
}

const testCtx = (patch: Partial<CatalogueContext> = {}): CatalogueContext => ({
  groupLabels,
  sections: optionSections,
  publicFiles: new Set([
    "/images/a.jpg",
    "/images/b.jpg",
    "/images/cars/a/required.webp",
    "/images/cars/a/full.jpg",
    "/images/cars/b/required.webp",
  ]),
  today: "2026-06-15",
  ...patch,
});

/** Clone a car's options and apply `edit` to option `index`. */
function withOption(car: Car, index: number, edit: Partial<CarOption>): Car {
  const options = (car.options ?? []).map((o) => ({ ...o }));
  Object.assign(options[index], edit);
  return { ...car, options };
}

function expectProblem(
  cars: Car[],
  rule: Rule,
  carId: string,
  path: string,
  ctx = testCtx(),
) {
  const problems = validateCatalogue(cars, ctx);
  expect(problems).toContainEqual(
    expect.objectContaining({ rule, carId, path }),
  );
}

describe("validateCatalogue rules", () => {
  it("passes a valid synthetic catalogue", () => {
    expect(validateCatalogue([makeCar("a"), makeCar("b")], testCtx())).toEqual(
      [],
    );
  });

  it("unique-car-id: two cars with one id", () => {
    expectProblem([makeCar("a"), makeCar("a")], "unique-car-id", "a", "id");
  });

  it("required-fields: missing brand, NaN mass, unknown powertrain", () => {
    const broken = makeCar("a", {
      brand: "",
      mass: Number.NaN,
      powertrain: "hybrid" as Car["powertrain"],
    });
    expectProblem([broken], "required-fields", "a", "brand");
    expectProblem([broken], "required-fields", "a", "mass");
    expectProblem([broken], "required-fields", "a", "powertrain");
  });

  it("ranges: mass in tonnes, negative co2, zero price, discount ≥ price", () => {
    expectProblem([makeCar("a", { mass: 2.2 })], "ranges", "a", "mass");
    expectProblem([makeCar("a", { co2: -1 })], "ranges", "a", "co2");
    expectProblem([makeCar("a", { basePrice: 0 })], "ranges", "a", "basePrice");
    expectProblem(
      [makeCar("a", { discount: 50000 })],
      "ranges",
      "a",
      "discount",
    );
    expectProblem([makeCar("a", { baseRate: 199 })], "ranges", "a", "baseRate");
    expectProblem(
      [makeCar("a", { kaskoOffers: [80, -5] })],
      "ranges",
      "a",
      "kaskoOffers[1]",
    );
    expectProblem(
      [withOption(makeCar("a"), 3, { price: -1 })],
      "ranges",
      "a",
      "options[3].price",
    );
  });

  it("contains-exists: bundles an option the car doesn't have", () => {
    const car = withOption(makeCar("a"), 2, { contains: ["a#3", "a#9"] });
    expectProblem([car], "contains-exists", "a", "options[2].contains[1]");
  });

  it("contains-exists: bundles itself", () => {
    const car = withOption(makeCar("a"), 2, { contains: ["a#2"] });
    expectProblem([car], "contains-exists", "a", "options[2].contains[0]");
  });

  it("group-registered: group missing from sections.ts", () => {
    const car = withOption(makeCar("a"), 3, { group: "seats" });
    expectProblem([car], "group-registered", "a", "options[3].group");
  });

  it("group-registered: labelled but in no section", () => {
    const ctx = testCtx({ groupLabels: { ...groupLabels, seats: "Istmed" } });
    const car = withOption(makeCar("a"), 3, { group: "seats" });
    expectProblem([car], "group-registered", "a", "options[3].group", ctx);
  });

  it("group-single-required: two required options in one group", () => {
    let car = withOption(makeCar("a"), 0, { required: true });
    car = withOption(car, 1, { required: true });
    expectProblem([car], "group-single-required", "a", "options[1].required");
  });

  it("unique-option-name: two options with one name", () => {
    const car = withOption(makeCar("a"), 1, { name: "Paint A" });
    expectProblem([car], "unique-option-name", "a", "options[1].name");
  });

  it("local-image-exists: /images path not in public/", () => {
    const car = makeCar("a", { images: { full: "/images/missing.jpg" } });
    expectProblem([car], "local-image-exists", "a", "images.full");
  });

  it("image-unique-across-cars: second car reuses the first car's image", () => {
    const a = makeCar("a");
    const b = makeCar("b", {
      images: { ...makeCar("b").images, full: a.images!.full },
    });
    expectProblem([a, b], "image-unique-across-cars", "b", "images.full");
  });

  it("image-unique-across-cars: reuse via imageSources", () => {
    const a = makeCar("a");
    const b = makeCar("b", {
      imageSources: { required: a.imageSources!.required },
    });
    expectProblem(
      [a, b],
      "image-unique-across-cars",
      "b",
      "imageSources.required",
    );
  });

  it("image-unique-across-cars: one car reusing its own image across presets is fine", () => {
    const url = "https://img.example/a/same.jpg";
    const car = makeCar("a", {
      images: {
        required: "/images/cars/a/required.webp",
        full: "/images/cars/a/full.jpg",
      },
      imageSources: { required: url, full: url },
    });
    expect(validateCatalogue([car], testCtx())).toEqual([]);
  });

  it("image rules: variants sharing model images use the model folder", () => {
    // What expandModel emits for two variants inheriting the model's images.
    const images = { required: "/images/cars/m/required.webp" };
    const imageSources = { required: "https://img.example/m/req.jpg" };
    const v1 = makeCar("a", { images, imageSources, imageDir: "m" });
    const v2 = makeCar("b", { images, imageSources, imageDir: "m" });
    const ctx = testCtx({ publicFiles: new Set(["/images/cars/m/required.webp"]) });
    expect(validateCatalogue([v1, v2], ctx)).toEqual([]);
    // Without imageDir the same path is another car's folder.
    expectProblem(
      [makeCar("a", { images, imageSources })],
      "image-source-path",
      "a",
      "images.required",
      ctx,
    );
    // A third car outside the model reusing the image is still flagged.
    const c = makeCar("c", { images, imageSources, imageDir: "c" });
    expectProblem([v1, c], "image-unique-across-cars", "c", "images.required", ctx);
  });

  it("image-local-only: images.* is a remote URL", () => {
    for (const url of [
      "https://cdn.example/a.jpg",
      "http://cdn.example/a.jpg",
      "//cdn.example/a.jpg",
    ]) {
      const car = makeCar("a", { images: { full: url } });
      expectProblem([car], "image-local-only", "a", "images.full");
    }
  });

  it("image-source-path: imageSources without a local images path", () => {
    const car = makeCar("a", {
      imageSources: {
        required: "https://img.example/a/req.jpg",
        full: "https://img.example/a/full.jpg",
      },
      images: { required: "/images/cars/a/required.webp" },
    });
    expectProblem([car], "image-source-path", "a", "images.full");
  });

  it("image-source-path: images path outside the /images/cars/<carId>/<preset> convention", () => {
    for (const full of [
      "/images/a.jpg", // not under /images/cars/
      "/images/cars/b/full.jpg", // another car's folder
      "/images/cars/a/required.webp", // another preset
      "/images/cars/a/full.gif", // unsupported extension
    ]) {
      const car = makeCar("a", {
        images: { required: "/images/cars/a/required.webp", full },
        imageSources: {
          required: "https://img.example/a/req.jpg",
          full: "https://img.example/a/full.jpg",
        },
      });
      expectProblem([car], "image-source-path", "a", "images.full");
    }
  });

  it("image-source-path: downloaded image without an imageSources URL", () => {
    const car = makeCar("a", { imageSources: undefined });
    expectProblem([car], "image-source-path", "a", "images.required");
  });

  it("image-source-path: a disabled car may keep only imageSources", () => {
    const car = makeCar("a", { disabled: true, images: undefined });
    expect(validateCatalogue([car], testCtx())).toEqual([]);
    const active = makeCar("a", { images: undefined });
    expectProblem([active], "image-source-path", "a", "images.required");
  });

  it("source-format: http URL, impossible date, future date, bad imageSources", () => {
    expectProblem(
      [
        makeCar("a", {
          source: { url: "http://x.example", retrieved: "2026-01-01" },
        }),
      ],
      "source-format",
      "a",
      "source.url",
    );
    expectProblem(
      [
        makeCar("a", {
          source: { url: "https://x.example", retrieved: "2026-02-30" },
        }),
      ],
      "source-format",
      "a",
      "source.retrieved",
    );
    expectProblem(
      [
        makeCar("a", {
          source: { url: "https://x.example", retrieved: "2026-06-16" },
        }),
      ],
      "source-format",
      "a",
      "source.retrieved",
    );
    expectProblem(
      [makeCar("a", { imageSources: { full: "/images/a.jpg" } })],
      "source-format",
      "a",
      "imageSources.full",
    );
    expectProblem(
      [
        makeCar("a", {
          imageSources: {
            side: "https://x.example/s.jpg",
          } as Car["imageSources"],
        }),
      ],
      "source-format",
      "a",
      "imageSources.side",
    );
  });

  it("source-format: a valid source passes", () => {
    const car = makeCar("a", {
      source: {
        url: "https://x.example/cfg",
        retrieved: "2026-06-15",
        note: "ok",
      },
    });
    expect(validateCatalogue([car], testCtx())).toEqual([]);
  });

  it("catalogue-files: car file not in the ordered list", () => {
    const a = makeCar("a");
    const ctx = testCtx({
      carFiles: [
        { path: "test-brand/a.ts", car: a },
        { path: "test-brand/b.ts", car: makeCar("b") },
      ],
    });
    expectProblem([a], "catalogue-files", "b", "file", ctx);
  });

  it("catalogue-files: listed car without a file", () => {
    const ctx = testCtx({
      carFiles: [{ path: "test-brand/a.ts", car: makeCar("a") }],
    });
    expectProblem(
      [makeCar("a"), makeCar("b")],
      "catalogue-files",
      "b",
      "file",
      ctx,
    );
  });

  it("catalogue-files: file name or brand folder doesn't match", () => {
    const a = makeCar("a");
    const ctx = testCtx({ carFiles: [{ path: "bmw/a.ts", car: a }] });
    expectProblem([a], "catalogue-files", "a", "file", ctx);
  });

  it("option-id-format: id doesn't match <carId>#<index>", () => {
    const car = withOption(makeCar("a"), 2, { id: "a#7" });
    expectProblem([car], "option-id-format", "a", "options[2].id");
  });

  it("ev-zero-co2: ev with co2 > 0", () => {
    const car = makeCar("a", { powertrain: "ev", fuel: "electric", co2: 12 });
    expectProblem([car], "ev-zero-co2", "a", "co2");
  });

  it("powertrain-fuel: each mismatched pairing", () => {
    for (const [powertrain, fuel] of [
      ["ev", "petrol"],
      ["phev", "electric"],
      ["ice", "phev"],
      ["ice", "electric"],
    ] as const) {
      const car = makeCar("a", {
        powertrain,
        fuel,
        co2: powertrain === "ev" ? 0 : 100,
      });
      expectProblem([car], "powertrain-fuel", "a", "fuel");
    }
    const diesel = makeCar("a", { fuel: "diesel" });
    expect(validateCatalogue([diesel], testCtx())).toEqual([]);
  });

  it("model-ev-mix: an ev tagged with the same model as an ICE car", () => {
    const ice = makeCar("a", { model: "Test X" });
    const ev = makeCar("b", {
      model: "Test X",
      powertrain: "ev",
      fuel: "electric",
      co2: 0,
    });
    expectProblem([ice, ev], "model-ev-mix", "b", "model");
    // Disabled variants count too.
    expectProblem(
      [ice, { ...ev, disabled: true, images: undefined }],
      "model-ev-mix",
      "b",
      "model",
    );
  });

  it("model-ev-mix: ICE + PHEV, two evs, or another brand's model pass", () => {
    const ice = makeCar("a", { model: "Test X" });
    const phev = makeCar("b", { model: "Test X", powertrain: "phev", fuel: "phev" });
    expect(validateCatalogue([ice, phev], testCtx())).toEqual([]);
    const ev = { powertrain: "ev", fuel: "electric", co2: 0 } as const;
    expect(
      validateCatalogue(
        [makeCar("a", { model: "Test E", ...ev }), makeCar("b", { model: "Test E", ...ev })],
        testCtx(),
      ),
    ).toEqual([]);
    const otherBrandEv = makeCar("b", { model: "Test X", brand: "Other", ...ev });
    expect(validateCatalogue([ice, otherBrandEv], testCtx())).toEqual([]);
  });
});

// --- Model-file rules on deliberately broken synthetic models ---------------

function makeVariant(id: string, patch: Partial<RawVariant> = {}): RawVariant {
  return {
    id,
    name: "Test X " + id,
    basePrice: 50000,
    discount: 1000,
    powertrain: "ice",
    fuel: "petrol",
    co2: 150,
    mass: 2200,
    powerKw: 200,
    ...patch,
  };
}

function makeModel(id: string, patch: Partial<RawModel> = {}): RawModel {
  return {
    id,
    brand: "Test Brand",
    model: "Test " + id,
    options: {
      paintA: { name: "Paint A", price: 1000, group: "paint" },
      pack: { name: "Pack", price: 3000, contains: ["extra"] },
      extra: { name: "Extra", price: 500 },
    },
    variants: [makeVariant(id + "_1"), makeVariant(id + "_2")],
    ...patch,
  };
}

function expectModelProblem(
  models: RawModel[],
  rule: Rule,
  modelId: string,
  path: string,
  ctx: ModelContext = {},
) {
  expect(validateModels(models, ctx)).toContainEqual(
    expect.objectContaining({ rule, carId: modelId, path }),
  );
}

const withOverrides = (
  model: RawModel,
  index: number,
  options: RawVariant["options"],
): RawModel => ({
  ...model,
  variants: model.variants.map((v, i) => (i === index ? { ...v, options } : v)),
});

describe("validateModels rules", () => {
  it("passes a valid synthetic model list", () => {
    const ok = withOverrides(makeModel("m"), 1, {
      paintA: "required",
      pack: { price: 2000, recommended: true, description: "Variant text" },
      extra: "included",
    });
    expect(validateModels([ok, makeModel("n")])).toEqual([]);
  });

  it("model-shape: bad id, no brand, no variants, 2+ variants without model", () => {
    expectModelProblem([makeModel("Bad-Id")], "model-shape", "Bad-Id", "id");
    expectModelProblem([makeModel("m", { brand: "" })], "model-shape", "m", "brand");
    expectModelProblem([makeModel("m", { variants: [] })], "model-shape", "m", "variants");
    expectModelProblem(
      [makeModel("m", { model: undefined })],
      "model-shape",
      "m",
      "model",
    );
    // A single-variant model may leave model unset.
    expect(
      validateModels([makeModel("m", { model: undefined, variants: [makeVariant("m_1")] })]),
    ).toEqual([]);
  });

  it("unique-model-id: two models with one id, or a model id that is another model's car id", () => {
    expectModelProblem([makeModel("m"), makeModel("m", { model: "Other" })], "unique-model-id", "m", "id");
    const clash = makeModel("n", { variants: [makeVariant("m"), makeVariant("n_2")] });
    expectModelProblem([makeModel("m"), clash], "unique-model-id", "m", "id");
    // A model id equal to its own variant's id is fine.
    const own = makeModel("solo", { model: undefined, variants: [makeVariant("solo")] });
    expect(validateModels([own])).toEqual([]);
  });

  it("unique-model-name: one brand + model in two files", () => {
    expectModelProblem(
      [makeModel("m"), makeModel("n", { model: "Test m" })],
      "unique-model-name",
      "n",
      "model",
    );
    const otherBrand = makeModel("n", { model: "Test m", brand: "Other" });
    expect(validateModels([makeModel("m"), otherBrand])).toEqual([]);
  });

  it("option-key-format: integer-like, capitalised or non-ASCII keys", () => {
    for (const key of ["7", "Paint", "rims_21", "värv"]) {
      const model = makeModel("m", {
        options: { ...makeModel("m").options, [key]: { name: "X " + key, price: 1 } },
      });
      expectModelProblem([model], "option-key-format", "m", `options.${key}`);
    }
  });

  it("contains-exists: unknown key or itself", () => {
    const options = makeModel("m").options!;
    expectModelProblem(
      [makeModel("m", { options: { ...options, pack: { name: "Pack", price: 1, contains: ["extra", "nope"] } } })],
      "contains-exists",
      "m",
      "options.pack.contains[1]",
    );
    expectModelProblem(
      [makeModel("m", { options: { ...options, pack: { name: "Pack", price: 1, contains: ["pack"] } } })],
      "contains-exists",
      "m",
      "options.pack.contains[0]",
    );
  });

  it("override-key-exists: a variant overrides a key the model doesn't have", () => {
    expectModelProblem(
      [withOverrides(makeModel("m"), 1, { rims19: "unavailable" })],
      "override-key-exists",
      "m",
      "variants[1].options.rims19",
    );
  });

  it("override-format: unknown string, non-patchable field, negative price, non-boolean flag", () => {
    const m = makeModel("m");
    expectModelProblem(
      [withOverrides(m, 0, { extra: "optional" as "required" })],
      "override-format",
      "m",
      "variants[0].options.extra",
    );
    expectModelProblem(
      [withOverrides(m, 0, { extra: { name: "Renamed" } as never })],
      "override-format",
      "m",
      "variants[0].options.extra.name",
    );
    expectModelProblem(
      [withOverrides(m, 0, { extra: { price: -1 } })],
      "override-format",
      "m",
      "variants[0].options.extra.price",
    );
    expectModelProblem(
      [withOverrides(m, 0, { extra: { required: "yes" as never } })],
      "override-format",
      "m",
      "variants[0].options.extra.required",
    );
  });

  it("override-conflict: included with required or a price", () => {
    const m = makeModel("m");
    for (const extra of [
      { included: true, required: true },
      { included: true, price: 0 },
    ]) {
      expectModelProblem(
        [withOverrides(m, 1, { extra })],
        "override-conflict",
        "m",
        "variants[1].options.extra",
      );
    }
    // "required" on an option the model already requires is allowed.
    const req = makeModel("m", {
      options: { ...m.options, extra: { name: "Extra", price: 500, required: true } },
    });
    expect(validateModels([withOverrides(req, 0, { extra: "required" })])).toEqual([]);
  });

  it("model-ev-mix: an ev variant in a model with ICE variants, disabled ones too", () => {
    const ev = { powertrain: "ev", fuel: "electric", co2: 0 } as const;
    expectModelProblem(
      [makeModel("m", { variants: [makeVariant("a"), makeVariant("b", { ...ev, disabled: true })] })],
      "model-ev-mix",
      "m",
      "variants[1].powertrain",
    );
    const phev = makeVariant("b", { powertrain: "phev", fuel: "phev" });
    expect(validateModels([makeModel("m", { variants: [makeVariant("a"), phev] })])).toEqual([]);
    expect(
      validateModels([makeModel("m", { variants: [makeVariant("a", ev), makeVariant("b", ev)] })]),
    ).toEqual([]);
  });

  it("catalogue-files: model file not in the ordered list, listed model without a file, wrong path", () => {
    const m = makeModel("m");
    const n = makeModel("n");
    expectModelProblem([m], "catalogue-files", "n", "file", {
      modelFiles: [
        { path: "test-brand/m.ts", model: m },
        { path: "test-brand/n.ts", model: n },
      ],
    });
    expectModelProblem([m, n], "catalogue-files", "n", "file", {
      modelFiles: [{ path: "test-brand/m.ts", model: m }],
    });
    expectModelProblem([m], "catalogue-files", "m", "file", {
      modelFiles: [{ path: "bmw/m.ts", model: m }],
    });
    expect(
      validateModels([m], { modelFiles: [{ path: "test-brand/m.ts", model: m }] }),
    ).toEqual([]);
  });
});
