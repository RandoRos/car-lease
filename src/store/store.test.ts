import { describe, expect, it, vi } from "vitest";
import { initialState, reducer, selectedOptions, type AppState } from "./store.tsx";
import { defaultCurrentCar } from "../domain/currentCar.ts";
import { activeCars } from "../domain/cars.ts";
import { effectiveInterestRate } from "../domain/rates.ts";
// Two synthetic variants of one model file, appended after the real catalogue
// so activeCars[0] (the default car) is unchanged. The real X3 pair can't be
// used: it is disabled. Built through expandModel like the catalogue.
const variants = await vi.hoisted(async () => {
  const { expandModel } = await import("../domain/catalogue/expand.ts");
  const { defineModel } = await import("../domain/catalogue/shared.ts");
  const numbers = {
    basePrice: 60000,
    discount: 0,
    powertrain: "ice",
    fuel: "petrol",
    co2: 150,
    mass: 2200,
    powerKw: 200,
  } as const;
  const [low, high] = expandModel(
    defineModel({
      id: "test_x",
      brand: "Test Brand",
      model: "Test X",
      options: {
        metallic: { name: "Metallic", price: 1000, group: "paint" },
        rims21: { name: "Rims 21", price: 2000, group: "rims" },
        towBar: { name: "Tow bar", price: 800 },
        mats: { name: "Mats", price: 0 },
        dealerKit: { name: "Dealer kit", price: 150, required: true },
      },
      variants: [
        {
          id: "test_x_low",
          name: "Test X low",
          ...numbers,
          baseRate: 1.5,
          options: { dealerKit: "unavailable" },
        },
        {
          id: "test_x_high",
          name: "Test X high",
          ...numbers,
          baseRate: 2.5,
          options: {
            rims21: { price: 1800 },
            towBar: { price: 900 },
            mats: { price: 120 },
          },
        },
      ],
    }),
  );
  // Standalone car whose rims group lists one name twice (as X3 M50 does).
  const [twin] = expandModel(
    defineModel({
      id: "test_twin",
      brand: "Test Brand",
      options: {
        rims21: { name: "Rims 21", price: 1260, group: "rims" },
        rims21Alt: { name: "Rims 21", price: 1779, group: "rims" },
      },
      variants: [{ id: "test_twin", name: "Test twin", ...numbers, baseRate: 1.5 }],
    }),
  );
  // Option rules (#36): M Sport is optional here, so picking it swaps the
  // standard rims out for the package rims.
  const [ruled] = expandModel(
    defineModel({
      id: "test_rules",
      brand: "Test Brand",
      options: {
        mSport: { name: "M sportpakett", price: 3960, group: "pack", contains: ["rimsM"] },
        rimsStd: { name: "19 standard", price: 0, group: "rims", excludes: ["mSport"] },
        rimsM: { name: "19 M", price: 0, group: "rims", requires: ["mSport"] },
        adaptive: { name: "Adaptive M", price: 890, requires: ["mSport"] },
      },
      variants: [
        {
          id: "test_rules",
          name: "Test rules",
          ...numbers,
          baseRate: 1.5,
          options: { rimsStd: "included" },
        },
      ],
    }),
  );
  return { low, high, twin, ruled };
});

vi.mock("../domain/cars.ts", async (importOriginal) => {
  const real = await importOriginal<typeof import("../domain/cars.ts")>();
  const extra = [variants.low, variants.high, variants.twin, variants.ruled];
  return {
    ...real,
    cars: [...real.cars, ...extra],
    activeCars: [...real.activeCars, ...extra],
  };
});

function edited(): AppState {
  let s = initialState();
  s = reducer(s, { type: "setBaselineField", key: "monthlyPayment", value: 450 });
  s = reducer(s, { type: "setBaselineField", key: "kasko", value: 33.3 });
  return s;
}

describe("initialState", () => {
  it("seeds the baseline from currentCar.ts as a copy", () => {
    const s = initialState();
    expect(s.currentCar).toEqual(defaultCurrentCar);
    expect(s.currentCar).not.toBe(defaultCurrentCar);
  });
});

describe("setBaselineField", () => {
  it("updates exactly one field", () => {
    const s = reducer(initialState(), {
      type: "setBaselineField",
      key: "fuelPerMonth",
      value: 120,
    });
    expect(s.currentCar).toEqual({ ...defaultCurrentCar, fuelPerMonth: 120 });
  });

  it("does not mutate the defaults", () => {
    edited();
    expect(defaultCurrentCar.monthlyPayment).toBe(618);
    expect(defaultCurrentCar.kasko).toBe(57.1);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    "ignores invalid value %s",
    (value) => {
      const before = initialState();
      const after = reducer(before, { type: "setBaselineField", key: "mtpl", value });
      expect(after).toBe(before);
    },
  );

  it("returns the same state when the value is unchanged", () => {
    const before = initialState();
    const after = reducer(before, {
      type: "setBaselineField",
      key: "monthlyPayment",
      value: defaultCurrentCar.monthlyPayment,
    });
    expect(after).toBe(before);
  });
});

describe("resetBaseline", () => {
  it("restores the currentCar.ts defaults and leaves the configuration alone", () => {
    let s = edited();
    s = reducer(s, { type: "setParam", key: "leaseTerm", value: 36 });
    const after = reducer(s, { type: "resetBaseline" });
    expect(after.currentCar).toEqual(defaultCurrentCar);
    expect(after.leaseTerm).toBe(36);
  });
});

describe("reset (Header button / R hotkey)", () => {
  it("keeps an edited baseline while resetting car and lease params", () => {
    let s = edited();
    const otherCar = activeCars[1] ?? activeCars[0];
    s = reducer(s, { type: "selectCar", carId: otherCar.id });
    s = reducer(s, { type: "setParam", key: "downpaymentPercent", value: 25 });
    s = reducer(s, { type: "setParam", key: "leaseTerm", value: 36 });
    const baseline = s.currentCar;

    const after = reducer(s, { type: "reset" });
    const fresh = initialState();
    expect(after.currentCar).toBe(baseline);
    expect(after.currentCar).toEqual({
      ...defaultCurrentCar,
      monthlyPayment: 450,
      kasko: 33.3,
    });
    expect(after.selectedCarId).toBe(fresh.selectedCarId);
    expect(after.downpaymentPercent).toBe(fresh.downpaymentPercent);
    expect(after.leaseTerm).toBe(fresh.leaseTerm);
  });
});

describe("selectCar between sibling variants (#8)", () => {
  const { low, high } = variants;
  const optionNames = (s: AppState) => selectedOptions(s).map((o) => o.name);

  function onLowWithChoices(): AppState {
    let s = reducer(initialState(), { type: "selectCar", carId: low.id });
    s = reducer(s, { type: "setGroupOption", group: "paint", optionId: "test_x_low#metallic" });
    s = reducer(s, { type: "setGroupOption", group: "rims", optionId: "test_x_low#rims21" });
    return reducer(s, { type: "toggleOption", optionId: "test_x_low#towBar", checked: true });
  }

  it("keeps the user's choices by key and adds the new variant's required options", () => {
    const s = reducer(onLowWithChoices(), { type: "selectCar", carId: high.id });
    expect(s.selectedCarId).toBe(high.id);
    expect(optionNames(s)).toEqual(["Metallic", "Rims 21", "Tow bar", "Dealer kit"]);
  });

  it("doesn't carry an option that was €0 on the old variant", () => {
    // Mats is locked (€0) on low and €120 on high.
    const s = reducer(onLowWithChoices(), { type: "selectCar", carId: high.id });
    expect(optionNames(s)).not.toContain("Mats");
  });

  it("snaps the interest rate to the new variant", () => {
    let s = onLowWithChoices();
    s = reducer(s, { type: "setParam", key: "interestRate", value: 9 });
    s = reducer(s, { type: "selectCar", carId: high.id });
    expect(s.interestRate).toBe(effectiveInterestRate(high));
  });

  it("resets to the required preset when switching to another model", () => {
    const s = reducer(onLowWithChoices(), {
      type: "selectCar",
      carId: activeCars[0].id,
    });
    expect(s.selectedOptionIds).toEqual(initialState().selectedOptionIds);
  });

  it("resets to the required preset when re-selecting the same car", () => {
    const s = reducer(onLowWithChoices(), { type: "selectCar", carId: low.id });
    expect(optionNames(s)).toEqual(["Mats"]);
  });
});

describe("setGroupOption", () => {
  const { twin } = variants;
  const [first, second] = twin.options!;
  const onTwin = () => reducer(initialState(), { type: "selectCar", carId: twin.id });
  it("picks the option by id when two options in the group share a name", () => {
    let s = reducer(onTwin(), { type: "setGroupOption", group: "rims", optionId: second.id });
    expect([...s.selectedOptionIds]).toEqual([second.id]);
    s = reducer(s, { type: "setGroupOption", group: "rims", optionId: first.id });
    expect([...s.selectedOptionIds]).toEqual([first.id]);
  });
  it("clears a group without a required option for an unknown id", () => {
    let s = reducer(onTwin(), { type: "setGroupOption", group: "rims", optionId: second.id });
    s = reducer(s, { type: "setGroupOption", group: "rims", optionId: "" });
    expect(s.selectedOptionIds.size).toBe(0);
  });
});
describe("option rules in the reducer (#36)", () => {
  const { ruled } = variants;
  const id = (key: string) => ruled.id + "#" + key;
  const onRuled = () => reducer(initialState(), { type: "selectCar", carId: ruled.id });
  it("starts on the standard rims with no notice", () => {
    const s = onRuled();
    expect([...s.selectedOptionIds]).toEqual([id("rimsStd")]);
    expect(s.selectionNotice).toBeNull();
  });
  it("setGroupOption swaps the standard rims for the package rims and sets the notice", () => {
    const s = reducer(onRuled(), { type: "setGroupOption", group: "pack", optionId: id("mSport") });
    expect([...s.selectedOptionIds]).toEqual([id("mSport")]);
    expect(s.selectionNotice).toEqual({
      carId: ruled.id,
      change: {
        removed: [{ id: id("rimsStd"), reason: { kind: "excludedBy", id: id("mSport") } }],
        added: [{ id: id("rimsM") }],
      },
    });
  });
  it("toggleOption goes through the rules: M Sport off drops Adaptive M", () => {
    let s = reducer(onRuled(), { type: "setGroupOption", group: "pack", optionId: id("mSport") });
    s = reducer(s, { type: "toggleOption", optionId: id("adaptive"), checked: true });
    expect(s.selectionNotice).toBeNull();
    s = reducer(s, { type: "setGroupOption", group: "pack", optionId: "" });
    expect([...s.selectedOptionIds].sort()).toEqual([id("rimsStd")]);
    expect(s.selectionNotice?.change.removed).toEqual([
      { id: id("adaptive"), reason: { kind: "requires", anyOf: [id("mSport")] } },
    ]);
  });
  it("dismissNotice, applyPreset, reset and the next option action clear the notice", () => {
    const withNotice = () =>
      reducer(onRuled(), { type: "setGroupOption", group: "pack", optionId: id("mSport") });
    expect(withNotice().selectionNotice).not.toBeNull();
    expect(reducer(withNotice(), { type: "dismissNotice" }).selectionNotice).toBeNull();
    expect(reducer(withNotice(), { type: "applyPreset", presetId: "full" }).selectionNotice).toBeNull();
    expect(reducer(withNotice(), { type: "reset" }).selectionNotice).toBeNull();
    expect(
      reducer(withNotice(), { type: "toggleOption", optionId: id("adaptive"), checked: true })
        .selectionNotice,
    ).toBeNull();
    // A slider doesn't touch it.
    expect(
      reducer(withNotice(), { type: "setParam", key: "leaseTerm", value: 48 }).selectionNotice,
    ).not.toBeNull();
  });
  it("reset keeps the baseline", () => {
    let s = reducer(onRuled(), { type: "setBaselineField", key: "monthlyPayment", value: 450 });
    s = reducer(s, { type: "setGroupOption", group: "pack", optionId: id("mSport") });
    expect(reducer(s, { type: "reset" }).currentCar.monthlyPayment).toBe(450);
  });
});
