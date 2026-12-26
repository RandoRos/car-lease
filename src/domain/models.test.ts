import { describe, expect, it } from "vitest";
import { activeCars } from "./cars.ts";
import type { RawCarOption } from "./catalogue/shared.ts";
import {
  carryOverSelection,
  isSiblingVariant,
  modelKey,
  modelsByBrand,
  modelsFor,
  selectionAfterCarSwitch,
  shownVariant,
  variantLabel,
  variantOptionLabel,
} from "./models.ts";
import { formatEUR } from "./format.ts";
import { containedByMap, totalOptionsPrice } from "./options.ts";
import type { Car } from "./types.ts";

// Synthetic car with option ids stamped and `contains` names resolved to ids
// the same way cars.ts does.
function car(id: string, patch: Partial<Car> = {}, options: RawCarOption[] = []): Car {
  const idOfName = (n: string) => `${id}#${options.findIndex((o) => o.name === n)}`;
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
    options: options.map((o, i) => ({
      ...o,
      key: String(i),
      id: `${id}#${i}`,
      ...(o.contains && { contains: o.contains.map(idOfName) }),
    })),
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
  it("lists variant, discounted price, kW and fuel", () => {
    const c = car("a", {
      name: "BMW X3 30e",
      model: "BMW X3",
      powertrain: "phev",
      fuel: "phev",
      powerKw: 220,
      basePrice: 69200,
      discount: 13250,
    });
    expect(variantOptionLabel(c)).toBe(
      `30e · ${formatEUR(55950)} · 220 kW · Plug-in Hybrid`,
    );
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
  // options are standard (€0 or unlisted) on high, and high's dealer floor
  // differs.
  const low = car("low", { model: "Brand X" }, [
    { name: "Metallic", price: 1000, group: "paint" },
    { name: "Matt", price: 3000, group: "paint" },
    { name: "Rims 19", price: 0, group: "rims" },
    { name: "Rims 21", price: 2000, group: "rims" },
    { name: "Tow bar", price: 800 },
    { name: "Heated wheel", price: 300 },
    { name: "Sport pack", price: 4000 },
    { name: "Sunroof", price: 1500 },
    { name: "Only on low", price: 200 },
    { name: "Mats", price: 0 },
    { name: "Dealer kit", price: 150, required: true },
  ]);
  const high = car("high", { model: "Brand X", basePrice: 80000 }, [
    { name: "Metallic", price: 1000, group: "paint", required: true },
    { name: "Individual", price: 2000, group: "paint" },
    { name: "Rims 21", price: 2000, group: "rims" },
    { name: "Rims 22", price: 2600, group: "rims" },
    { name: "Tow bar", price: 900 },
    { name: "Heated wheel", price: 0 },
    { name: "Sport pack", price: 0, contains: ["Sunroof"] },
    { name: "Sunroof", price: 1500 },
    { name: "Mats", price: 120 },
    { name: "Dealer kit", price: 150 },
    { name: "Comfort pack", price: 2000, contains: ["Tow bar"] },
  ]);
  const sel = (c: Car, ...optionNames: string[]) =>
    new Set(optionNames.map((n) => idOf(c, n)));

  it("carries same-named group and non-group choices", () => {
    const result = carryOverSelection(low, high, sel(low, "Matt", "Rims 21", "Tow bar"));
    // Matt doesn't exist on high, so paint stays on high's required Metallic.
    expect(names(high, result)).toEqual([
      "Metallic",
      "Rims 21",
      "Tow bar",
      "Heated wheel",
      "Sport pack",
    ]);
  });

  it("replaces the target's required pick in a group with a carried choice", () => {
    const from = car("f", { model: "Brand X" }, [
      { name: "Individual", price: 2000, group: "paint" },
    ]);
    const result = carryOverSelection(from, high, sel(from, "Individual"));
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
    // Heated wheel and Sport pack are paid on low but €0 on high; Metallic is
    // high's required paint. They stay on exactly once, at high's price.
    const result = carryOverSelection(
      low,
      high,
      sel(low, "Heated wheel", "Sport pack", "Metallic"),
    );
    expect(names(high, result)).toEqual(["Metallic", "Heated wheel", "Sport pack"]);
    expect(totalOptionsPrice(picked(high, result))).toBe(1000);
  });

  it("keeps a choice bundled by a locked tier on the new variant without charging it", () => {
    // Sunroof is paid on low; high's €0 Sport pack contains it.
    const result = carryOverSelection(low, high, sel(low, "Sunroof"));
    const chosen = picked(high, result);
    expect(containedByMap(chosen)[idOf(high, "Sunroof")]).toBe("Sport pack");
    expect(totalOptionsPrice(chosen)).toBe(1000); // Metallic only
  });

  it("keeps a choice bundled by a carried paid tier without charging it twice", () => {
    const from = car("f", { model: "Brand X" }, [
      { name: "Tow bar", price: 800 },
      { name: "Comfort pack", price: 1800 },
    ]);
    const result = carryOverSelection(from, high, sel(from, "Tow bar", "Comfort pack"));
    const chosen = picked(high, result);
    expect(names(high, result)).toContain("Tow bar");
    expect(containedByMap(chosen)[idOf(high, "Tow bar")]).toBe("Comfort pack");
    // Metallic 1000 + Comfort pack 2000; Tow bar (900) is not charged.
    expect(totalOptionsPrice(chosen)).toBe(3000);
  });

  it("drops a choice the new variant doesn't list (standard there)", () => {
    const result = carryOverSelection(low, high, sel(low, "Only on low"));
    expect(names(high, result)).toEqual(["Metallic", "Heated wheel", "Sport pack"]);
  });

  it("maps duplicate names by occurrence, falling back to the first", () => {
    const dup = car("dup", { model: "Brand X" }, [
      { name: "Rims", price: 1000, group: "rims" },
      { name: "Rims", price: 1500, group: "rims" },
    ]);
    const dup2 = car("dup2", { model: "Brand X" }, [
      { name: "Rims", price: 1100, group: "rims" },
      { name: "Rims", price: 1600, group: "rims" },
    ]);
    const single = car("single", { model: "Brand X" }, [
      { name: "Rims", price: 1200, group: "rims" },
    ]);
    const second = new Set([idOf(dup, "Rims", 1)]);
    expect([...carryOverSelection(dup, dup2, second)]).toEqual([idOf(dup2, "Rims", 1)]);
    expect([...carryOverSelection(dup, single, second)]).toEqual([idOf(single, "Rims")]);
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
