import { describe, expect, it } from "vitest";
import { initialState, reducer, type AppState } from "./store.tsx";
import { defaultCurrentCar } from "../domain/currentCar.ts";
import { activeCars } from "../domain/cars.ts";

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
