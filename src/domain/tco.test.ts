import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Car, LeaseParams } from "./types.ts";
import { monthlyAllIn, paramsForCar } from "./pricing.ts";
import { rates } from "./rates.ts";
import { taxConfig } from "./taxConfig.ts";
import { defaultCurrentCar } from "./currentCar.ts";
import {
  compareToCurrent,
  comparisonCaveats,
  currentCosts,
  insuranceCaveat,
} from "./tco.ts";

// Synthetic cars (see pricing.test.ts "monthlyAllIn"): basePrice 50 000, ice,
// CO2 100, mass 2100 → regTax 850, price 50 850, Aastamaks 90. EURIBOR 2.5.
// Baseline: currentCar.ts defaults, 618 lease, 245 tax, MTPL 149.52 €/yr,
// kasko 57.10 €/mo → full allIn 618 + (245 + 834.72) / 12 = 707.976667.
const params: LeaseParams = {
  downpaymentPercent: 10,
  interestRate: 4,
  residualPercent: 40,
  leaseTerm: 60,
};

function makeCar(partial: Partial<Car>): Car {
  return {
    id: "test",
    brand: "Test",
    name: "Test",
    basePrice: 50000,
    discount: 0,
    powertrain: "ice",
    fuel: "petrol",
    co2: 100,
    mass: 2100,
    powerKw: 0,
    options: [],
    ...partial,
  };
}

const carA = makeCar({ id: "a", baseRate: 1, mtpl: 300, kasko: 50 }); // 3.5 %, known
const carC = makeCar({ id: "c", baseRate: 1, mtpl: 0, kaskoOffers: [80, 100] }); // MTPL unknown
const carB = makeCar({ id: "b", baseRate: 2 }); // 4.5 %, nothing quoted

const savedEuribor = rates.euribor3m;
beforeEach(() => {
  rates.euribor3m = 2.5;
});
afterEach(() => {
  rates.euribor3m = savedEuribor;
});

const allInOf = (car: Car) => monthlyAllIn(car, [], paramsForCar(car, params, false), taxConfig);

describe("currentCosts", () => {
  it("default baseline: allIn 707.976667, no running costs", () => {
    const cur = currentCosts(defaultCurrentCar);
    expect(cur.lease).toBe(618);
    expect(cur.annualTax).toBe(245);
    expect(cur.insurance.annual).toBeCloseTo(834.72, 9);
    expect(cur.allIn).toBeCloseTo(707.976667, 6);
    expect(cur.running.total).toBe(0);
    expect(cur.allInWithRunning).toBe(cur.allIn);
  });

  it("keeps running costs out of allIn and in allInWithRunning", () => {
    const cur = currentCosts({ ...defaultCurrentCar, fuelPerMonth: 120, maintenancePerMonth: 40 });
    expect(cur.running).toEqual({ fuel: 120, maintenance: 40, other: 0, total: 160 });
    expect(cur.allIn).toBeCloseTo(707.976667, 6);
    expect(cur.allInWithRunning).toBeCloseTo(867.976667, 6);
  });
});

describe("compareToCurrent", () => {
  it("car A (fully quoted): delta −105.32, lease delta −97.85, nothing excluded", () => {
    const cmp = compareToCurrent(allInOf(carA), defaultCurrentCar);
    expect(cmp.configured).toBeCloseTo(602.653125, 9);
    expect(cmp.current).toBeCloseTo(707.976667, 6);
    // 602.653125 − 707.976667.
    expect(cmp.delta).toBeCloseTo(-105.323542, 6);
    // 520.153125 − 618.
    expect(cmp.leaseDelta).toBeCloseTo(-97.846875, 9);
    expect(cmp.excludes).toEqual({ mtpl: false, kasko: false, running: 0 });
    expect(comparisonCaveats(cmp)).toEqual([]);
    // Parts: 90 − 245; 300 − 149.52; 50 − 57.1 (€/mo); 900 − 834.72.
    expect(cmp.parts.annualTax).toBe(-155);
    expect(cmp.parts.mtpl).toBeCloseTo(150.48, 9);
    expect(cmp.parts.kasko).toBeCloseTo(-7.1, 9);
    expect(cmp.parts.insurance).toBeCloseTo(65.28, 9);
  });

  it("car C (MTPL not quoted): the baseline MTPL is left out of both sides", () => {
    const cmp = compareToCurrent(allInOf(carC), defaultCurrentCar);
    // 520.153125 + (90 + 90 × 12) / 12.
    expect(cmp.configured).toBeCloseTo(617.653125, 9);
    // 618 + (245 + 57.1 × 12) / 12, no 149.52 MTPL.
    expect(cmp.current).toBeCloseTo(695.516667, 6);
    expect(cmp.delta).toBeCloseTo(-77.863542, 6);
    expect(cmp.excludes).toEqual({ mtpl: true, kasko: false, running: 0 });
    expect(comparisonCaveats(cmp)).toEqual(["ilma liikluskindlustuseta"]);
    expect(cmp.parts.mtpl).toBeNull();
    expect(cmp.parts.kasko).toBeCloseTo(32.9, 9);
    expect(cmp.parts.insurance).toBeNull();
  });

  it("car B (nothing quoted, 4.5 %): only lease and Aastamaks are compared", () => {
    const cmp = compareToCurrent(allInOf(carB), defaultCurrentCar);
    // 423.75 + 66 105 × 4.5 / 2400 = 547.696875; + 90 / 12.
    expect(cmp.configured).toBeCloseTo(555.196875, 9);
    // 618 + 245 / 12.
    expect(cmp.current).toBeCloseTo(638.416667, 6);
    expect(cmp.delta).toBeCloseTo(-83.219792, 6);
    expect(cmp.excludes).toEqual({ mtpl: true, kasko: true, running: 0 });
    expect(comparisonCaveats(cmp)).toEqual(["ilma kindlustuseta"]);
    expect(cmp.parts).toMatchObject({ mtpl: null, kasko: null, insurance: null });
  });

  it("baseline fuel 120 + maintenance 40 doesn't move the delta; it is reported as excluded", () => {
    const baseline = { ...defaultCurrentCar, fuelPerMonth: 120, maintenancePerMonth: 40 };
    const cmp = compareToCurrent(allInOf(carA), baseline);
    expect(cmp.delta).toBeCloseTo(-105.323542, 6);
    expect(cmp.excludes.running).toBe(160);
    expect(comparisonCaveats(cmp)).toEqual(["ei sisalda kütust, hooldust ega muud"]);
  });
});

describe("insuranceCaveat", () => {
  it("names the missing part", () => {
    expect(insuranceCaveat({ mtpl: false, kasko: false })).toBeNull();
    expect(insuranceCaveat({ mtpl: true, kasko: false })).toBe("ilma liikluskindlustuseta");
    expect(insuranceCaveat({ mtpl: false, kasko: true })).toBe("ilma kaskota");
    expect(insuranceCaveat({ mtpl: true, kasko: true })).toBe("ilma kindlustuseta");
  });
});
