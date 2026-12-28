import { describe, expect, it } from "vitest";
import { activeCars } from "./cars.ts";
import { expandModel } from "./catalogue/expand.ts";
import { defineModel, type RawVariant } from "./catalogue/shared.ts";
import {
  carryOverSelection,
  isSiblingVariant,
  modelKey,
  modelsByBrand,
  modelsFor,
  selectionAfterCarSwitch,
  selectionAfterCarSwitchWithChange,
  shownVariant,
  variantLabel,
  variantOptionLabel,
  cardTitle,
} from "./models.ts";
import { formatEUR } from "./format.ts";
import { containedByMap, totalOptionsPrice } from "./options.ts";
import type { Car, CarOption } from "./types.ts";

type TestOption = Omit<CarOption, "id" | "key"> & { key?: string };

// Synthetic car for grouping tests; option keys default to the list index.
function car(id: string, patch: Partial<Car> = {}, options: TestOption[] = []): Car {
  return {
    id,
    brand: "Brand",
    name: "Brand " + id,
    basePrice: 50000,
    discount: 0,
    powertrain: "ice",
    fuel: "petrol",
    co2: 150,
    mass: 2200,
    powerKw: 200,
    ...patch,
    options: options.map((o, i) => {
      const key = o.key ?? String(i);
      return { ...o, key, id: `${id}#${key}` };
    }),
  };
}

const ids = (list: Car[]) => list.map((c) => c.id);
const idOf = (c: Car, name: string, nth = 0) =>
  c.options!.filter((o) => o.name === name)[nth].id;
const picked = (c: Car, sel: Set<string>) =>
  c.options!.filter((o) => sel.has(o.id));
const names = (c: Car, sel: Set<string>) => picked(c, sel).map((o) => o.name);

describe("modelKey / isSiblingVariant", () => {
  const a = car("a", { model: "Brand X" });
  const b = car("b", { model: "Brand X" });
  it("treats same brand + model as siblings", () => {
    expect(modelKey(a)).toBe(modelKey(b));
    expect(isSiblingVariant(a, b)).toBe(true);
  });
  it("is false for the same car, untagged cars and other brands", () => {
    expect(isSiblingVariant(a, a)).toBe(false);
    expect(isSiblingVariant(car("c"), car("d"))).toBe(false);
    expect(isSiblingVariant(a, car("e", { brand: "Other", model: "Brand X" }))).toBe(
      false,
    );
  });
  it("keys an untagged car by its id", () => {
    expect(modelKey(car("c"))).toBe("car:c");
  });
});

describe("modelsFor", () => {
  it("groups two cars with the same brand + model into one model", () => {
    const models = modelsFor([
      car("a", { model: "Brand X" }),
      car("b", { model: "Brand X" }),
    ]);
    expect(models).toHaveLength(1);
    expect(models[0].label).toBe("Brand X");
    expect(ids(models[0].variants)).toEqual(["a", "b"]);
  });

  it("keeps the same model string under different brands apart", () => {
    const models = modelsFor([
      car("a", { model: "X" }),
      car("b", { brand: "Other", model: "X" }),
    ]);
    expect(models.map((m) => ids(m.variants))).toEqual([["a"], ["b"]]);
  });

  it("gives each untagged car its own single-variant model labelled by name", () => {
    const models = modelsFor([car("a"), car("b")]);
    expect(models.map((m) => [m.label, ids(m.variants)])).toEqual([
      ["Brand a", ["a"]],
      ["Brand b", ["b"]],
    ]);
  });

  it("orders variants by discounted base price, ties in catalogue order", () => {
    const models = modelsFor([
      car("pricey", { model: "Brand X", basePrice: 90000, discount: 10000 }), // 80000
      car("tieA", { model: "Brand X", basePrice: 60000, discount: 0 }), // 60000
      car("cheap", { model: "Brand X", basePrice: 70000, discount: 15000 }), // 55000
      car("tieB", { model: "Brand X", basePrice: 61000, discount: 1000 }), // 60000
    ]);
    expect(ids(models[0].variants)).toEqual(["cheap", "tieA", "tieB", "pricey"]);
  });

  it("places a model at its first active variant's catalogue position", () => {
    const models = modelsFor([
      car("x_off", { model: "Brand X", disabled: true }),
      car("solo"),
      car("x_on", { model: "Brand X" }),
      car("y"),
      car("x_on2", { model: "Brand X", basePrice: 1 }),
    ]);
    expect(models.map((m) => m.key)).toEqual([
      "car:solo",
      modelKey(car("x", { model: "Brand X" })),
      "car:y",
    ]);
  });

  it("excludes disabled cars: one active variant left is a single-variant model", () => {
    const models = modelsFor([
      car("a", { model: "Brand X" }),
      car("b", { model: "Brand X", disabled: true }),
    ]);
    expect(models).toHaveLength(1);
    expect(models[0].label).toBe("Brand X");
    expect(ids(models[0].variants)).toEqual(["a"]);
  });

  it("drops a model whose variants are all disabled", () => {
    expect(
      modelsFor([
        car("a", { model: "Brand X", disabled: true }),
        car("b", { model: "Brand X", disabled: true }),
      ]),
    ).toEqual([]);
  });

  it("covers every active car in the real catalogue exactly once", () => {
    const covered = modelsFor(activeCars).flatMap((m) => ids(m.variants));
    expect([...covered].sort()).toEqual(ids(activeCars).sort());
  });
});

describe("modelsByBrand", () => {
  it("pulls models together at each brand's first appearance", () => {
    const groups = modelsByBrand(
      modelsFor([
        car("a"),
        car("b", { brand: "Other" }),
        car("c"),
      ]),
    );
    expect(groups.map((g) => [g.brand, g.models.map((m) => m.key)])).toEqual([
      ["Brand", ["car:a", "car:c"]],
      ["Other", ["car:b"]],
    ]);
  });
});

describe("variantLabel", () => {
  it("strips the model prefix from the name", () => {
    expect(variantLabel(car("a", { name: "BMW X3 M50", model: "BMW X3" }))).toBe("M50");
  });
  it("falls back to the full name", () => {
    expect(variantLabel(car("a", { name: "X3 M50", model: "BMW X3" }))).toBe("X3 M50");
    expect(variantLabel(car("a", { name: "BMW X3", model: "BMW X3" }))).toBe("BMW X3");
    expect(variantLabel(car("a", { name: "BMW X3x", model: "BMW X3" }))).toBe("BMW X3x");
    expect(variantLabel(car("a", { name: "BMW 530e" }))).toBe("BMW 530e");
  });
});

describe("variantOptionLabel", () => {
  it("lists only variant and discounted price (#30: kW and fuel are on the card)", () => {
    const c = car("a", {
      name: "BMW X3 30e",
      model: "BMW X3",
      powertrain: "phev",
      fuel: "phev",
      powerKw: 220,
      basePrice: 69200,
      discount: 13250,
    });
    expect(variantOptionLabel(c)).toBe(`30e · ${formatEUR(55950)}`);
  });
});
describe("cardTitle (#30)", () => {
  const [x3] = modelsFor([
    car("m50", { name: "BMW X3 M50", model: "BMW X3", basePrice: 80000 }),
    car("30e", { name: "BMW X3 30e", model: "BMW X3", basePrice: 60000 }),
  ]);
  it("puts the variant after the model label on a multi-variant card", () => {
    expect(cardTitle(x3, x3.variants[0])).toEqual({ name: "BMW X3", variant: "30e" });
    expect(cardTitle(x3, x3.variants[1])).toEqual({ name: "BMW X3", variant: "M50" });
  });
  it("shows the full car name on a single-variant card", () => {
    const [solo] = modelsFor([car("x5", { name: "BMW X5 40", model: "BMW X5" })]);
    expect(cardTitle(solo, solo.variants[0])).toEqual({ name: "BMW X5 40" });
    const [untagged] = modelsFor([car("u", { name: "Tesla Model Y" })]);
    expect(cardTitle(untagged, untagged.variants[0])).toEqual({ name: "Tesla Model Y" });
  });
  it("shows the full name alone when it doesn't start with the model", () => {
    const [m] = modelsFor([
      car("a", { name: "X3 M50", model: "BMW X3" }),
      car("b", { name: "BMW X3 30e", model: "BMW X3" }),
    ]);
    expect(cardTitle(m, m.variants.find((c) => c.id === "a")!)).toEqual({ name: "X3 M50" });
  });
  it("titles the catalogue's i3 card by its shown variant", () => {
    const i3 = modelsFor(activeCars).find((m) => m.label === "BMW i3")!;
    // Another car selected: the cheapest variant is shown.
    expect(cardTitle(i3, shownVariant(i3, "elsewhere"))).toEqual({
      name: "BMW i3",
      variant: "40 xDrive",
    });
    expect(cardTitle(i3, shownVariant(i3, "i3_50"))).toEqual({
      name: "BMW i3",
      variant: "50 xDrive",
    });
  });
});

describe("shownVariant", () => {
  const [model] = modelsFor([
    car("a", { model: "Brand X", basePrice: 80000 }),
    car("b", { model: "Brand X", basePrice: 60000 }),
  ]);
  it("shows the selected car when it belongs to the model", () => {
    expect(shownVariant(model, "a").id).toBe("a");
  });
  it("shows the cheapest variant otherwise", () => {
    expect(shownVariant(model, "elsewhere").id).toBe("b");
  });
});

describe("carryOverSelection", () => {
  // `low` is the base engine, `high` the stronger one: some of low's paid
  // options are standard ("included") or not offered on high, and high's
  // dealer floor differs. Built the way the catalogue is: one model file,
  // expanded.
  const options = {
    metallic: { name: "Metallic", price: 1000, group: "paint" },
    matt: { name: "Matt", price: 3000, group: "paint" },
    individual: { name: "Individual", price: 2000, group: "paint" },
    rims19: { name: "Rims 19", price: 0, group: "rims" },
    rims21: { name: "Rims 21", price: 2000, group: "rims" },
    rims22: { name: "Rims 22", price: 2600, group: "rims" },
    towBar: { name: "Tow bar", price: 800 },
    heatedWheel: { name: "Heated wheel", price: 300 },
    sportPack: { name: "Sport pack", price: 4000 },
    sunroof: { name: "Sunroof", price: 1500 },
    onlyOnLow: { name: "Only on low", price: 200 },
    mats: { name: "Mats", price: 0 },
    dealerKit: { name: "Dealer kit", price: 150, required: true },
    comfortPack: { name: "Comfort pack", price: 2000 },
  } as const;
  type Key = keyof typeof options;
  // A variant offering only `keys` (plus overrides) of the model.
  const only = (
    keys: Key[],
    overrides: RawVariant<Key>["options"] = {},
  ): RawVariant<Key>["options"] => ({
    ...Object.fromEntries(
      (Object.keys(options) as Key[])
        .filter((k) => !keys.includes(k))
        .map((k) => [k, "unavailable" as const]),
    ),
    ...overrides,
  });
  const variant = (id: string, opts: RawVariant<Key>["options"]) => ({
    id,
    name: "Brand X " + id,
    basePrice: 50000,
    discount: 0,
    powertrain: "ice" as const,
    fuel: "petrol" as const,
    co2: 150,
    mass: 2200,
    powerKw: 200,
    options: opts,
  });
  const [low, high, paintOnly, comfortFrom] = expandModel(
    defineModel({
      id: "brand_x",
      brand: "Brand",
      model: "Brand X",
      // contains is set here: `as const` above would make it readonly.
      options: {
        ...options,
        sportPack: { ...options.sportPack, contains: ["sunroof"] },
        comfortPack: { ...options.comfortPack, contains: ["towBar"] },
      },
      variants: [
        variant("low", {
          individual: "unavailable",
          rims22: "unavailable",
          comfortPack: "unavailable",
        }),
        variant("high", {
          metallic: "required",
          matt: "unavailable",
          rims19: "unavailable",
          towBar: { price: 900 },
          heatedWheel: "included",
          sportPack: "included",
          onlyOnLow: "unavailable",
          mats: { price: 120 },
          dealerKit: { required: false },
        }),
        variant("f", only(["individual"])),
        variant("g", only(["towBar", "comfortPack"], { comfortPack: { price: 1800 } })),
      ],
    }),
  );
  const sel = (c: Car, ...optionNames: string[]) =>
    new Set(optionNames.map((n) => idOf(c, n)));

  it("expands the two variants as the test expects", () => {
    expect(names(high, new Set(high.options!.map((o) => o.id)))).toEqual([
      "Metallic",
      "Individual",
      "Rims 21",
      "Rims 22",
      "Tow bar",
      "Heated wheel",
      "Sport pack",
      "Sunroof",
      "Mats",
      "Dealer kit",
      "Comfort pack",
    ]);
  });

  it("carries the same key's group and non-group choices", () => {
    const result = carryOverSelection(low, high, sel(low, "Matt", "Rims 21", "Tow bar"));
    // Matt is unavailable on high, so paint stays on high's required Metallic.
    expect(names(high, result)).toEqual([
      "Metallic",
      "Rims 21",
      "Tow bar",
      "Heated wheel",
      "Sport pack",
    ]);
  });

  it("replaces the target's required pick in a group with a carried choice", () => {
    const result = carryOverSelection(paintOnly, high, sel(paintOnly, "Individual"));
    expect(names(high, result).filter((n) => n === "Metallic" || n === "Individual")).toEqual([
      "Individual",
    ]);
  });

  it("falls back to no pick in a group without a required option", () => {
    const back = carryOverSelection(high, low, sel(high, "Rims 22"));
    // low's €0 "Rims 19" is its locked rim, so the group falls back to it;
    // paint has no required option on low, so it falls back to none.
    expect(names(low, back)).toEqual(["Rims 19", "Mats", "Dealer kit"]);
  });

  it("always includes the target's required preset", () => {
    const result = carryOverSelection(low, high, new Set());
    expect(names(high, result)).toEqual(["Metallic", "Heated wheel", "Sport pack"]);
  });

  it("does not carry options that were locked on the old variant", () => {
    // Mats (€0) and Dealer kit (required) are low's floor, not user choices;
    // on high they cost money and must not be added silently.
    const result = carryOverSelection(low, high, sel(low, "Rims 19", "Mats", "Dealer kit"));
    expect(names(high, result)).toEqual(["Metallic", "Heated wheel", "Sport pack"]);
  });

  it("treats a choice that is locked on the new variant as already on", () => {
    // Heated wheel and Sport pack are paid on low but "included" on high;
    // Metallic is high's required paint. They stay on exactly once, at
    // high's price.
    const result = carryOverSelection(
      low,
      high,
      sel(low, "Heated wheel", "Sport pack", "Metallic"),
    );
    expect(names(high, result)).toEqual(["Metallic", "Heated wheel", "Sport pack"]);
    expect(totalOptionsPrice(high, picked(high, result))).toBe(1000);
  });

  it("keeps a choice bundled by a locked tier on the new variant without charging it", () => {
    // Sunroof is paid on low; high's included Sport pack contains it.
    const result = carryOverSelection(low, high, sel(low, "Sunroof"));
    const chosen = picked(high, result);
    expect(containedByMap(high, chosen)[idOf(high, "Sunroof")]).toBe("Sport pack");
    expect(totalOptionsPrice(high, chosen)).toBe(1000); // Metallic only
  });

  it("keeps a choice bundled by a carried paid tier without charging it twice", () => {
    const result = carryOverSelection(
      comfortFrom,
      high,
      sel(comfortFrom, "Tow bar", "Comfort pack"),
    );
    const chosen = picked(high, result);
    expect(names(high, result)).toContain("Tow bar");
    expect(containedByMap(high, chosen)[idOf(high, "Tow bar")]).toBe("Comfort pack");
    // Metallic 1000 + Comfort pack 2000; Tow bar (900) is not charged.
    expect(totalOptionsPrice(high, chosen)).toBe(3000);
  });

  it("drops a choice the new variant doesn't offer", () => {
    const result = carryOverSelection(low, high, sel(low, "Only on low"));
    expect(names(high, result)).toEqual(["Metallic", "Heated wheel", "Sport pack"]);
  });

  it("matches by key: same name under another key isn't carried", () => {
    const from = car("p", { model: "Brand X" }, [
      { key: "rims21", name: "Rims", price: 1000, group: "rims" },
      { key: "rims21Alt", name: "Rims", price: 1500, group: "rims" },
    ]);
    const to = car("q", { model: "Brand X" }, [
      { key: "rims21", name: "Rims", price: 1100, group: "rims" },
      { key: "rims21Alt", name: "Rims", price: 1600, group: "rims" },
    ]);
    const single = car("r", { model: "Brand X" }, [
      { key: "rims21", name: "Rims", price: 1200, group: "rims" },
    ]);
    const alt = new Set(["p#rims21Alt"]);
    expect([...carryOverSelection(from, to, alt)]).toEqual(["q#rims21Alt"]);
    // No fallback to another key with the same name.
    expect([...carryOverSelection(from, single, alt)]).toEqual([]);
  });

  it("matches by key: a renamed option under the same key is carried", () => {
    const from = car("p", { model: "Brand X" }, [
      { key: "towBar", name: "Tow bar", price: 800 },
    ]);
    const to = car("q", { model: "Brand X" }, [
      { key: "towBar", name: "Haakeseade", price: 900 },
    ]);
    expect([...carryOverSelection(from, to, new Set(["p#towBar"]))]).toEqual(["q#towBar"]);
  });

  it("returns only ids of the new variant's options", () => {
    const everything = new Set(low.options!.map((o) => o.id));
    const highIds = new Set(high.options!.map((o) => o.id));
    for (const id of carryOverSelection(low, high, everything)) {
      expect(highIds.has(id)).toBe(true);
    }
  });
});

describe("selectionAfterCarSwitch", () => {
  const a = car("a", { model: "Brand X" }, [
    { name: "Tow bar", price: 800 },
    { name: "Mats", price: 0 },
  ]);
  const b = car("b", { model: "Brand X" }, [
    { name: "Tow bar", price: 900 },
    { name: "Mats", price: 0 },
  ]);
  const other = car("o", {}, [
    { name: "Tow bar", price: 900 },
    { name: "Mats", price: 0 },
  ]);
  const chosen = new Set([idOf(a, "Tow bar"), idOf(a, "Mats")]);

  it("carries choices to a sibling variant", () => {
    expect(names(b, selectionAfterCarSwitch(a, b, chosen))).toEqual(["Tow bar", "Mats"]);
  });
  it("resets to the required preset for another model", () => {
    expect(names(other, selectionAfterCarSwitch(a, other, chosen))).toEqual(["Mats"]);
  });
  it("resets to the required preset when re-selecting the same car", () => {
    expect(names(a, selectionAfterCarSwitch(a, a, chosen))).toEqual(["Mats"]);
  });
});
describe("carry-over with option rules (#36)", () => {
  const ruled = defineModel({
    id: "ruled",
    brand: "Brand",
    model: "Ruled",
    options: {
      sport: { name: "Sport", price: 3000 },
      susp: { name: "Adaptive", price: 900, requires: ["sport"] },
      rims19: { name: "19", price: 0, group: "rims" },
      rims21: { name: "21", price: 2000, group: "rims", requires: ["susp"] },
    },
    variants: [
      {
        id: "r1",
        name: "Ruled 1",
        basePrice: 60000,
        discount: 0,
        powertrain: "ev",
        fuel: "electric",
        co2: 0,
        mass: 2500,
        powerKw: 200,
        options: { sport: "required" },
      },
      {
        id: "r2",
        name: "Ruled 2",
        basePrice: 70000,
        discount: 0,
        powertrain: "ev",
        fuel: "electric",
        co2: 0,
        mass: 2500,
        powerKw: 300,
        // No Sport here, so its adaptive suspension and 21" rims can't stay.
        options: { sport: "unavailable" },
      },
    ],
  });
  const [r1, r2] = expandModel(ruled);
  it("expands r2's adaptive suspension with an emptied requirement", () => {
    // The real catalogue would mark it unavailable (requires-satisfiable);
    // here it shows that carry-over still drops what can't be fitted.
    expect(r2.options!.find((o) => o.key === "susp")!.requires).toEqual([[]]);
  });
  it("drops a carried pick whose requirement the target lacks, and reports it", () => {
    const from = new Set(["r1#sport", "r1#susp", "r1#rims21"]);
    const r = selectionAfterCarSwitchWithChange(r1, r2, from);
    expect([...r.ids].sort()).toEqual(["r2#rims19"]);
    expect(r.change.removed).toEqual([
      { id: "r2#susp", reason: { kind: "requires", anyOf: [] } },
      { id: "r2#rims21", reason: { kind: "requires", anyOf: ["r2#susp"] } },
    ]);
    expect(r.change.added).toEqual([{ id: "r2#rims19" }]);
    expect(carryOverSelection(r1, r2, from)).toEqual(r.ids);
  });
  it("keeps carried picks the target can fit, with no change to report", () => {
    const from = new Set(["r1#sport", "r1#susp", "r1#rims21"]);
    const r = selectionAfterCarSwitchWithChange(r2, r1, new Set(["r2#rims19"]));
    expect([...r.ids].sort()).toEqual(["r1#rims19", "r1#sport"]);
    expect(r.change).toEqual({ removed: [], added: [] });
    expect([...carryOverSelection(r1, r1, from)].sort()).toEqual(["r1#rims21", "r1#sport", "r1#susp"]);
  });
});
