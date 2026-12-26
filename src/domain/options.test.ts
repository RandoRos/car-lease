import { describe, expect, it } from "vitest";
import {
  activePreset,
  containedByMap,
  isStructurallyLocked,
  optionsForPreset,
  optionsPriceFor,
  totalOptionsPrice,
} from "./options.ts";
import { presets } from "./presets.ts";
import type { Car, CarOption } from "./types.ts";

const opt = (o: Partial<CarOption> & { id: string; name: string }): CarOption => ({
  price: 100,
  key: o.id.split("#")[1],
  ...o,
});

const car = {
  id: "c",
  options: [
    opt({ id: "c#0", name: "Included", price: 0 }),
    opt({ id: "c#1", name: "Dealer", price: 50, required: true }),
    opt({ id: "c#2", name: "Rec", price: 200, recommended: true }),
    opt({ id: "c#3", name: "Paint A", price: 300, group: "paint" }),
    opt({ id: "c#4", name: "Paint B", price: 600, group: "paint" }),
    opt({ id: "c#5", name: "Tier", price: 1000, contains: ["Rec"] }),
  ],
} as unknown as Car;

const preset = (id: string) => presets.find((p) => p.id === id)!;

describe("isStructurallyLocked", () => {
  it("locks required and zero-price options only", () => {
    expect(isStructurallyLocked(car.options![0])).toBe(true);
    expect(isStructurallyLocked(car.options![1])).toBe(true);
    expect(isStructurallyLocked(car.options![2])).toBe(false);
  });
});

describe("optionsForPreset", () => {
  it("required preset picks only locked options", () => {
    expect(optionsForPreset(car, preset("required")).map((o) => o.id)).toEqual([
      "c#0",
      "c#1",
    ]);
  });
  it("full preset keeps the last option per group", () => {
    const ids = optionsForPreset(car, preset("full")).map((o) => o.id);
    expect(ids).toContain("c#4");
    expect(ids).not.toContain("c#3");
  });
});

describe("bundling", () => {
  it("containedByMap maps bundled names to the tier", () => {
    expect(containedByMap([car.options![5]])).toEqual({ Rec: "Tier" });
  });
  it("does not double-charge bundled options", () => {
    const sel = [car.options![2], car.options![5]];
    expect(totalOptionsPrice(sel)).toBe(1000);
  });
  it("optionsPriceFor(full) skips bundled Rec", () => {
    // 0 + 50 + (Rec bundled) + 600 (last paint) + 1000
    expect(optionsPriceFor(car, preset("full"))).toBe(1650);
  });
});

describe("activePreset", () => {
  it("detects an exact preset match and null otherwise", () => {
    const ids = new Set(optionsForPreset(car, preset("required")).map((o) => o.id));
    expect(activePreset(car, ids, presets)).toBe("required");
    expect(activePreset(car, new Set(["c#2"]), presets)).toBeNull();
  });
});
