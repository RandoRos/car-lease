import { describe, expect, it } from "vitest";
import { activePreset, optionsForPreset } from "../options.ts";
import { presets } from "../presets.ts";
import type { Car } from "../types.ts";
import { expandModel, keyToId } from "./expand.ts";
import { defineModel, type RawVariant } from "./shared.ts";

const variant = (
  id: string,
  patch: Partial<RawVariant<"paint" | "pack" | "extra" | "rims" | "seats">> = {},
) => ({
  id,
  name: "Test X " + id,
  basePrice: 60000,
  discount: 1000,
  powertrain: "ice" as const,
  fuel: "petrol" as const,
  co2: 150,
  mass: 2200,
  powerKw: 200,
  ...patch,
});

// Built through defineModel so the option keys stay a literal union and the
// spreads below keep compile-time key checking.
const baseModel = defineModel({
  id: "test_x",
  brand: "Test",
  model: "Test X",
  options: {
    paint: { name: "Metallic", price: 1000, group: "paint", recommended: true },
    pack: {
      name: "Pack",
      price: 3000,
      code: "337",
      contains: ["extra", "seats"],
      description: "Model text",
    },
    extra: { name: "Extra", price: 500 },
    rims: { name: "Rims 21", price: 2000, group: "rims", required: true },
    seats: { name: "Seats", price: 800 },
  },
  variants: [],
});

const optionOf = (car: Car, key: string) =>
  car.options!.find((o) => o.key === key);

describe("expandModel", () => {
  it("emits one Car per variant in variants[] order with key-based ids", () => {
    const cars = expandModel(
      defineModel({ ...baseModel, variants: [variant("a"), variant("b")] }),
    );
    expect(cars.map((c) => c.id)).toEqual(["a", "b"]);
    expect(cars[0]).toMatchObject({ brand: "Test", model: "Test X", name: "Test X a" });
    expect(cars[1].options!.map((o) => o.id)).toEqual([
      "b#paint",
      "b#pack",
      "b#extra",
      "b#rims",
      "b#seats",
    ]);
    expect(keyToId("b", "pack")).toBe("b#pack");
  });

  it("copies the model option as written when there is no override", () => {
    const [car] = expandModel(defineModel({ ...baseModel, variants: [variant("a")] }));
    expect(optionOf(car, "pack")).toEqual({
      id: "a#pack",
      key: "pack",
      name: "Pack",
      price: 3000,
      code: "337",
      contains: ["a#extra", "a#seats"],
      description: "Model text",
    });
    expect(optionOf(car, "paint")).toEqual({
      id: "a#paint",
      key: "paint",
      name: "Metallic",
      price: 1000,
      group: "paint",
      recommended: true,
    });
  });

  it('"required" makes the option dealer-required', () => {
    const [car] = expandModel(
      defineModel({ ...baseModel, variants: [variant("a", { options: { extra: "required" } })] }),
    );
    expect(optionOf(car, "extra")).toEqual({
      id: "a#extra",
      key: "extra",
      name: "Extra",
      price: 500,
      required: true,
    });
  });

  it('"included" is price 0, standard and not required', () => {
    const [car] = expandModel(
      defineModel({
        ...baseModel,
        variants: [variant("a", { options: { rims: "included", pack: { included: true } } })],
      }),
    );
    expect(optionOf(car, "rims")).toEqual({
      id: "a#rims",
      key: "rims",
      name: "Rims 21",
      price: 0,
      group: "rims",
      standard: true,
    });
    expect(optionOf(car, "pack")).toMatchObject({ price: 0, standard: true });
  });

  it('"included" options are on in every preset and activePreset still matches', () => {
    const [car] = expandModel(
      defineModel({ ...baseModel, variants: [variant("a", { options: { seats: "included" } })] }),
    );
    for (const p of presets) {
      const chosen = optionsForPreset(car, p);
      expect(chosen.map((o) => o.key)).toContain("seats");
      expect(activePreset(car, new Set(chosen.map((o) => o.id)), presets)).toBe(p.id);
    }
  });

  it('"unavailable" removes the option and its contains entries', () => {
    const [car] = expandModel(
      defineModel({ ...baseModel, variants: [variant("a", { options: { extra: "unavailable" } })] }),
    );
    expect(optionOf(car, "extra")).toBeUndefined();
    expect(car.options!.map((o) => o.key)).toEqual(["paint", "pack", "rims", "seats"]);
    expect(optionOf(car, "pack")!.contains).toEqual(["a#seats"]);
  });

  it("a patch replaces each defined field and nothing else", () => {
    const [car] = expandModel(
      defineModel({
        ...baseModel,
        variants: [
          variant("a", {
            options: {
              pack: { price: 2500, recommended: true, description: "Variant text" },
              rims: { required: false },
              paint: { recommended: false, required: true },
            },
          }),
        ],
      }),
    );
    expect(optionOf(car, "pack")).toMatchObject({
      name: "Pack",
      price: 2500,
      recommended: true,
      description: "Variant text",
      code: "337",
    });
    expect(optionOf(car, "rims")).toEqual({
      id: "a#rims",
      key: "rims",
      name: "Rims 21",
      price: 2000,
      group: "rims",
    });
    expect(optionOf(car, "paint")).toEqual({
      id: "a#paint",
      key: "paint",
      name: "Metallic",
      price: 1000,
      group: "paint",
      required: true,
    });
  });

  it("keeps declaration order, not variant override order", () => {
    const [car] = expandModel(
      defineModel({
        ...baseModel,
        variants: [variant("a", { options: { seats: "required", paint: "required" } })],
      }),
    );
    expect(car.options!.map((o) => o.key)).toEqual(["paint", "pack", "extra", "rims", "seats"]);
  });

  it("omits model when unset and options when the model has none", () => {
    const [car] = expandModel(
      defineModel({ id: "solo", brand: "Test", variants: [variant("solo")] }),
    );
    expect("model" in car).toBe(false);
    expect("options" in car).toBe(false);
    expect("disabled" in car).toBe(false);
  });

  it("copies disabled from the variant", () => {
    const [car] = expandModel(
      defineModel({ ...baseModel, variants: [variant("a", { disabled: true })] }),
    );
    expect(car.disabled).toBe(true);
  });
});

describe("expandModel: model-level defaults", () => {
  const source = { url: "https://x.example/m", retrieved: "2026-01-01" };
  const shared = {
    ...baseModel,
    baseRate: 1.99,
    mtpl: 150,
    cropWidth: 120,
    cropAnchor: "center",
    source,
  } as const;
  it("inherits each shared field the variant doesn't set", () => {
    const [car] = expandModel(defineModel({ ...shared, variants: [variant("a")] }));
    expect(car).toMatchObject({ baseRate: 1.99, mtpl: 150, cropWidth: 120, cropAnchor: "center", source });
  });

  it("a variant value replaces the model value wholesale, 0 included", () => {
    const own = { url: "https://x.example/a", retrieved: "2026-02-02" };
    const [car] = expandModel(
      defineModel({ ...shared, variants: [variant("a", { baseRate: 2.5, mtpl: 0, source: own })] }),
    );
    expect(car).toMatchObject({ baseRate: 2.5, mtpl: 0, source: own, cropWidth: 120 });
  });

  it("kasko and kaskoOffers come from one place", () => {
    const model = { ...shared, kaskoOffers: [80, 100] };
    const [inherits, ownKasko, ownOffers] = expandModel(
      defineModel({
        ...model,
        variants: [variant("a"), variant("b", { kasko: 70 }), variant("c", { kaskoOffers: [60] })],
      }),
    );
    expect(inherits.kaskoOffers).toEqual([80, 100]);
    expect(inherits.kasko).toBeUndefined();
    // An inherited kaskoOffers would win over the variant's own kasko.
    expect(ownKasko.kasko).toBe(70);
    expect(ownKasko.kaskoOffers).toBeUndefined();
    expect(ownOffers.kaskoOffers).toEqual([60]);
  });

  it("model images give every variant imageDir = model id", () => {
    const images = { required: "/images/cars/test_x/required.webp" };
    const imageSources = { required: "https://img.example/x.jpg" };
    const [a] = expandModel(
      defineModel({ ...shared, images, imageSources, variants: [variant("a")] }),
    );
    expect(a).toMatchObject({ images, imageSources, imageDir: "test_x" });
  });

  it("images and imageSources come from the variant as a pair, without imageDir", () => {
    const own = { required: "https://img.example/a.jpg" };
    const [a] = expandModel(
      defineModel({
        ...shared,
        images: { required: "/images/cars/test_x/required.webp" },
        imageSources: { required: "https://img.example/x.jpg" },
        variants: [variant("a", { imageSources: own })],
      }),
    );
    expect(a.imageSources).toEqual(own);
    expect(a.images).toBeUndefined();
    expect(a.imageDir).toBeUndefined();
  });

  it("no images anywhere: no imageDir", () => {
    const [a] = expandModel(defineModel({ ...shared, variants: [variant("a")] }));
    expect("imageDir" in a).toBe(false);
  });
});

describe("defineModel types", () => {
  it("rejects unknown keys in overrides and contains at compile time", () => {
    defineModel({
      id: "t",
      brand: "T",
      options: {
        a: { name: "A", price: 1 },
        // @ts-expect-error "nope" is not an option key of this model
        b: { name: "B", price: 1, contains: ["a", "nope"] },
      },
      variants: [
        // @ts-expect-error "typo" is not an option key of this model
        { ...variant("t"), options: { a: "required", typo: "unavailable" } },
      ],
    });
    expect(true).toBe(true);
  });
});
describe("expandModel: rule fields (#36)", () => {
  const rulesModel = defineModel({
    id: "rules_x",
    brand: "Test",
    model: "Rules X",
    options: {
      sport: { name: "Sport", price: 3000, group: "pack" },
      pro: { name: "Pro", price: 6000, group: "pack" },
      susp: { name: "Adaptive", price: 900, requires: ["sport", "pro"] },
      rims19: { name: "19", price: 0, group: "rims", excludes: ["sport", "pro"] },
      rims21: {
        name: "21",
        price: 2250,
        group: "rims",
        priceSource: "ee-config",
        requires: [["sport", "pro"], ["susp"]],
      },
      wheel: {
        name: "M wheel",
        price: 320,
        priceSource: "de-converted",
        priceWith: { sport: { price: 110, priceSource: "ee-config" }, pro: 100 },
      },
      seats: { name: "Seats", price: 900, includedWith: ["pro"] },
      curated: { name: "Old", price: 10, hidden: true },
    },
    variants: [],
  });
  // variant() types its overrides for baseModel's keys; these have none.
  const plain = (id: string) => ({ ...variant(id), options: undefined });
  const expand = (v: RawVariant<keyof NonNullable<typeof rulesModel.options> & string>) =>
    expandModel(defineModel({ ...rulesModel, variants: [v] }))[0];
  it("turns keys into ids; a flat requires is one clause", () => {
    const car = expand(plain("a"));
    expect(optionOf(car, "susp")!.requires).toEqual([["a#sport", "a#pro"]]);
    expect(optionOf(car, "rims21")!.requires).toEqual([
      ["a#sport", "a#pro"],
      ["a#susp"],
    ]);
    expect(optionOf(car, "rims19")!.excludes).toEqual(["a#sport", "a#pro"]);
    expect(optionOf(car, "wheel")).toMatchObject({
      priceSource: "de-converted",
      priceWith: [
        { id: "a#sport", price: 110, priceSource: "ee-config" },
        { id: "a#pro", price: 100 },
      ],
    });
    expect(optionOf(car, "wheel")!.priceWith![1]).not.toHaveProperty("priceSource");
    expect(optionOf(car, "seats")!.includedWith).toEqual(["a#pro"]);
    expect(optionOf(car, "rims21")!.priceSource).toBe("ee-config");
  });
  it("hidden options are not emitted and drop out of other options' fields", () => {
    const car = expand(plain("a"));
    expect(optionOf(car, "curated")).toBeUndefined();
  });
  it("drops unavailable keys from every rule field; an emptied clause stays", () => {
    const car = expand({ ...plain("a"), options: { pro: "unavailable", susp: "unavailable" } });
    expect(optionOf(car, "rims21")!.requires).toEqual([["a#sport"], []]);
    expect(optionOf(car, "rims19")!.excludes).toEqual(["a#sport"]);
    expect(optionOf(car, "wheel")!.priceWith).toEqual([
      { id: "a#sport", price: 110, priceSource: "ee-config" },
    ]);
    expect(optionOf(car, "seats")).not.toHaveProperty("includedWith");
  });
  it("a variant patch replaces priceSource, priceWith and includedWith wholesale", () => {
    const car = expand({
      ...plain("a"),
      options: {
        wheel: { price: 300, priceSource: "ee-offer", priceWith: { pro: 0 } },
        seats: { includedWith: ["sport"] },
      },
    });
    expect(optionOf(car, "wheel")).toMatchObject({
      price: 300,
      priceSource: "ee-offer",
      priceWith: [{ id: "a#pro", price: 0 }],
    });
    expect(optionOf(car, "seats")!.includedWith).toEqual(["a#sport"]);
  });
  it('"included" drops the price fields but keeps requires/excludes', () => {
    const car = expand({ ...plain("a"), options: { wheel: "included", rims19: "included" } });
    const wheel = optionOf(car, "wheel")!;
    expect(wheel).toMatchObject({ price: 0, standard: true });
    expect(wheel).not.toHaveProperty("priceWith");
    expect(wheel).not.toHaveProperty("priceSource");
    expect(optionOf(car, "rims19")!.excludes).toEqual(["a#sport", "a#pro"]);
  });
  it("rejects unknown keys in the rule fields at compile time", () => {
    defineModel({
      id: "t",
      brand: "T",
      options: {
        a: { name: "A", price: 1 },
        // @ts-expect-error "nope" is not an option key of this model
        b: { name: "B", price: 1, requires: ["a", "nope"] },
        // @ts-expect-error "nope" is not an option key of this model
        c: { name: "C", price: 1, excludes: ["nope"] },
        // @ts-expect-error "nope" is not an option key of this model
        d: { name: "D", price: 1, includedWith: ["nope"] },
        // @ts-expect-error "nope" is not an option key of this model
        e: { name: "E", price: 1, priceWith: { nope: 1 } },
        // @ts-expect-error "nope" is not an option key of this model
        f: { name: "F", price: 1, requires: [["a"], ["nope"]] },
      },
      variants: [
        // @ts-expect-error "nope" is not an option key of this model
        { ...variant("t"), options: { a: { priceWith: { nope: 1 } } } },
      ],
    });
    expect(true).toBe(true);
  });
});
