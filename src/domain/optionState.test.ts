import { describe, expect, it } from "vitest";
import { expandModel } from "./catalogue/expand.ts";
import { defineModel } from "./catalogue/shared.ts";
import {
  groupOptionLabel,
  hasEstimatedPrices,
  optionState,
  selectionHasEstimate,
} from "./optionState.ts";
import { viewOf } from "./rules.ts";
import { cars } from "./cars.ts";
import { formatEUR } from "./format.ts";

const [car] = expandModel(
  defineModel({
    id: "st",
    brand: "Test",
    options: {
      mSport: { name: "M sportpakett", price: 3960, group: "pack", contains: ["rimsM"] },
      rimsStd: { name: "19 standard", price: 0, group: "rims", excludes: ["mSport"] },
      rimsM: { name: "19 M", price: 0, group: "rims", requires: ["mSport"] },
      rims20: { name: "20 Fünfspeiche", price: 1050, group: "rims", priceSource: "de-converted" },
      mWheel: {
        name: "M wheel",
        price: 320,
        priceSource: "de-converted",
        priceWith: { mSport: { price: 110, priceSource: "ee-config" } },
      },
      adaptive: { name: "Adaptive M", price: 890, priceSource: "ee-config", requires: ["mSport"] },
    },
    variants: [
      {
        id: "st",
        name: "St",
        basePrice: 1,
        discount: 0,
        powertrain: "ev",
        fuel: "electric",
        co2: 0,
        mass: 2000,
        powerKw: 1,
        options: { mSport: "required", rimsStd: "included" },
      },
    ],
  }),
);
const o = (key: string) => car.options!.find((x) => x.key === key)!;
const view = viewOf(car, new Set(["st#mSport"]));

describe("optionState", () => {
  it("a converted price is an estimate; an Estonian one isn't", () => {
    expect(optionState(o("rims20"), view)).toMatchObject({ estimated: true, price: { price: 1050 } });
    expect(groupOptionLabel(o("rims20"), optionState(o("rims20"), view))).toBe(
      "20 Fünfspeiche (+" + formatEUR(1050) + " est.)",
    );
    expect(optionState(o("adaptive"), view).estimated).toBe(false);
  });
  it("a package price shows its hint and drops the estimate", () => {
    expect(optionState(o("mWheel"), view)).toMatchObject({
      estimated: false,
      price: { price: 110 },
      priceHint: "Koos: M sportpakett · muidu " + formatEUR(320),
    });
  });
  it("bundled and excluded-by-required options", () => {
    expect(optionState(o("rimsM"), view).bundledBy).toBe("M sportpakett");
    expect(groupOptionLabel(o("rimsM"), optionState(o("rimsM"), view))).toBe("19 M (Sisaldub)");
    const std = optionState(o("rimsStd"), view);
    expect(std.disabledReason).toBe("Ei sobi: M sportpakett");
    expect(groupOptionLabel(o("rimsStd"), std)).toBe("19 standard (Standard) — ei sobi: m sportpakett");
  });
  it("legend and summary markers", () => {
    expect(hasEstimatedPrices(car)).toBe(true);
    expect(cars.filter((c) => !c.id.startsWith("i3_")).some(hasEstimatedPrices)).toBe(false);
    expect(selectionHasEstimate([o("mSport"), o("mWheel")], viewOf(car, new Set(["st#mSport", "st#mWheel"])))).toBe(false);
    expect(selectionHasEstimate([o("mSport"), o("rims20")], viewOf(car, new Set(["st#mSport", "st#rims20"])))).toBe(true);
  });
});
