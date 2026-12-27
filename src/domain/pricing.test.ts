import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Car, CarOption, LeaseParams, Preset } from "./types.ts";
import {
  discountedBase,
  financialsFor,
  leaseBreakdown,
  monthlyAllIn,
  monthlyPayment,
  paramsForCar,
  totalPrice,
} from "./pricing.ts";
import { effectiveInterestRate, rates } from "./rates.ts";
import { comparisonRows } from "./comparison.ts";
import { optionsForPreset, totalOptionsPrice } from "./options.ts";
import { taxConfig } from "./taxConfig.ts";
import { computeTaxFor } from "./tax.ts";
import { activeCars, cars } from "./cars.ts";
import { mainPrices } from "./__fixtures__/mainPrices.ts";
import { presets } from "./presets.ts";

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
    co2: 0,
    mass: 0,
    powerKw: 0,
    ...partial,
  };
}

describe("monthlyPayment (money-factor method)", () => {
  it("sums depreciation and finance fees", () => {
    // financed 45000, residual 20000, rate 4%, term 60.
    // dep = (45000-20000)/60 = 416.6667
    // fin = (45000+20000)*(4/2400) = 65000*0.0016667 = 108.3333
    // total ≈ 525.
    expect(monthlyPayment(45000, 20000, 4, 60)).toBeCloseTo(525, 4);
  });

  it("returns 0 for a non-positive term", () => {
    expect(monthlyPayment(45000, 20000, 4, 0)).toBe(0);
  });

  it("never returns a negative payment", () => {
    // residual > financed with 0 interest → depreciation negative → clamp 0.
    expect(monthlyPayment(10000, 30000, 0, 60)).toBe(0);
  });
});

describe("leaseBreakdown", () => {
  it("splits price into downpayment / financed / residual", () => {
    const b = leaseBreakdown(50000, params);
    expect(b.downpayment).toBe(5000);
    expect(b.financed).toBe(45000);
    expect(b.residual).toBe(20000);
  });
});

describe("options pricing + bundling", () => {
  const opts: CarOption[] = [
    { id: "c#0", key: "0", name: "Tier", price: 3000, contains: ["c#1"] },
    { id: "c#1", key: "1", name: "Heated seats", price: 800 },
    { id: "c#2", key: "2", name: "Tow bar", price: 1200 },
  ];

  it("does not double-charge a bundled option", () => {
    // Tier (3000) + Tow bar (1200); Heated seats bundled into Tier → skipped.
    expect(totalOptionsPrice({ options: opts } as Car, opts)).toBe(4200);
  });
});

describe("totalPrice", () => {
  it("adds discounted base + options + registration tax", () => {
    const car = makeCar({ basePrice: 50000, discount: 2000, co2: 100, mass: 2100 });
    const opts: CarOption[] = [{ id: "c#0", key: "0", name: "X", price: 1000 }];
    // regTax: base 150 + 100*5 + (2100-2000)*2 = 150 + 500 + 200 = 850.
    // total: 48000 + 1000 + 850 = 49850.
    expect(totalPrice(car, opts, taxConfig)).toBe(49850);
  });

  it("omits registration tax when no config passed", () => {
    const car = makeCar({ basePrice: 50000, discount: 2000 });
    expect(totalPrice(car, [], undefined)).toBe(discountedBase(car));
  });
  // FinancialSummary used to sum these three inline; pin that totalPrice()
  // matches that sum exactly (not just closely) for every real car + preset.
  it("matches discountedBase + options + regTax for every active car at each preset", () => {
    for (const car of activeCars) {
      for (const preset of presets) {
        const opts = optionsForPreset(car, preset);
        const inline =
          discountedBase(car) +
          totalOptionsPrice(car, opts) +
          computeTaxFor(car, taxConfig.registration);
        expect(totalPrice(car, opts, taxConfig), `${car.id} @ ${preset.id}`).toBe(inline);
      }
    }
  });
});

describe("financialsFor — no double-count of registration tax", () => {
  const preset: Preset = {
    id: "required",
    label: "Required",
    includes: (o) => !!o.required || o.price === 0,
  };

  it("finances reg tax into price but does not re-add it to totalOverTerm", () => {
    const car = makeCar({
      basePrice: 50000,
      discount: 0,
      co2: 100,
      mass: 2100,
      mtpl: 300, // annual €
      kasko: 50, // monthly €
      options: [],
    });
    const f = financialsFor(car, preset, params, taxConfig);

    // regTax = 850, folded into totalPrice = 50850.
    expect(f.regTax).toBe(850);
    expect(f.totalPrice).toBe(50850);
    // kasko is monthly (50); insurance annual = mtpl 300 + 50*12 = 900.
    expect(f.kasko).toBe(50);
    expect(f.kaskoAnnual).toBe(600);
    expect(f.insurance).toBe(900);

    // totalOverTerm = downpayment + monthly*term + (annualTax + insurance)*years.
    // It must NOT contain a second regTax term.
    const years = params.leaseTerm / 12;
    const expected =
      f.downpayment + f.monthly * params.leaseTerm + (f.annualTax + f.insurance) * years;
    expect(f.totalOverTerm).toBeCloseTo(expected, 6);
  });
});
describe("option rules leave pre-#36 cars unchanged (main a0edf95)", () => {
  const params: LeaseParams = {
    downpaymentPercent: 10,
    interestRate: 4,
    residualPercent: 40,
    leaseTerm: 60,
  };
  const hasRules = (car: Car) =>
    (car.options ?? []).some(
      (o) => o.priceWith || o.includedWith || o.requires || o.excludes || o.priceSource,
    );
  it("every car without rule fields keeps its preset ids, options price, total and monthly", () => {
    const checked: string[] = [];
    for (const car of cars) {
      if (hasRules(car)) continue;
      const pinned = mainPrices[car.id];
      expect(pinned, `${car.id} is new: add it to mainPrices or give it rules`).toBeDefined();
      for (const preset of presets) {
        const fin = financialsFor(car, preset, params, taxConfig);
        expect(
          {
            keys: optionsForPreset(car, preset).map((o) => o.key),
            optionsPrice: fin.optionsPrice,
            totalPrice: fin.totalPrice,
            monthly: Math.round(fin.monthly * 100) / 100,
          },
          `${car.id} @ ${preset.id}`,
        ).toEqual(pinned[preset.id]);
      }
      checked.push(car.id);
    }
    // Every car on main that has no rules today is covered.
    expect(checked.length).toBeGreaterThanOrEqual(Object.keys(mainPrices).length - 2);
  });
});

// #40: one all-in model for every view. Synthetic cars so a catalogue data
// update never has to touch these numbers. EURIBOR is pinned to 2.5 here.
describe("paramsForCar / monthlyAllIn (#40)", () => {
  const savedEuribor = rates.euribor3m;
  beforeEach(() => {
    rates.euribor3m = 2.5;
  });
  afterEach(() => {
    rates.euribor3m = savedEuribor;
  });

  // basePrice 50 000, ice, CO2 100, mass 2100, no options: regTax 850 (see
  // "totalPrice" above), price 50 850, downpayment 5085, residual 20 340.
  const carA = makeCar({
    id: "a",
    co2: 100,
    mass: 2100,
    baseRate: 1,
    mtpl: 300,
    kasko: 50,
    options: [],
  });

  it("paramsForCar: each car's own live rate unless overridden", () => {
    const user: LeaseParams = { ...params, interestRate: 5.5 };
    // baseRate + EURIBOR 2.5; no baseRate falls back to 4.0 (rates.ts).
    expect(paramsForCar(carA, user, false).interestRate).toBe(3.5);
    expect(paramsForCar(makeCar({ baseRate: 2 }), user, false).interestRate).toBe(4.5);
    expect(paramsForCar(makeCar({}), user, false).interestRate).toBe(4);
    for (const car of [carA, makeCar({ baseRate: 2 }), makeCar({})]) {
      expect(paramsForCar(car, user, true)).toEqual(user);
    }
    // Only the rate changes.
    expect(paramsForCar(carA, user, false)).toEqual({ ...user, interestRate: 3.5 });
  });

  it("car A at its own 3.5 %: lease, allIn and total over term", () => {
    const fin = monthlyAllIn(carA, [], paramsForCar(carA, params, false), taxConfig);
    expect(fin.regTax).toBe(850);
    expect(fin.totalPrice).toBe(50850);
    expect(fin.downpayment).toBe(5085);
    expect(fin.financed).toBe(45765);
    expect(fin.residual).toBe(20340);
    expect(fin.annualTax).toBe(90);
    expect(fin.insurance.annual).toBe(900);
    expect(fin.interestRate).toBe(3.5);
    // Depreciation (45 765 − 20 340) / 60 = 423.75; finance (45 765 + 20 340)
    // × 3.5 / 2400 = 96.403125.
    expect(fin.lease).toBeCloseTo(520.153125, 9);
    // + (90 + 900) / 12 = 82.5.
    expect(fin.allIn).toBeCloseTo(602.653125, 9);
    // 5085 + 520.153125 × 60 + (90 + 900) × 5; regTax is not added again.
    expect(fin.totalOverTerm).toBeCloseTo(41244.1875, 6);
  });

  it("car A at 4 % and 5.5 %", () => {
    const at4 = monthlyAllIn(carA, [], { ...params, interestRate: 4 }, taxConfig);
    // 423.75 + 66 105 × 4 / 2400 = 423.75 + 110.175.
    expect(at4.lease).toBeCloseTo(533.925, 9);
    expect(at4.totalOverTerm).toBeCloseTo(42070.5, 6);
    const at55 = monthlyAllIn(carA, [], { ...params, interestRate: 5.5 }, taxConfig);
    // 423.75 + 66 105 × 5.5 / 2400 = 423.75 + 151.490625.
    expect(at55.lease).toBeCloseTo(575.240625, 9);
  });

  it("financialsFor equals monthlyAllIn field by field for every active car × preset", () => {
    for (const car of activeCars) {
      for (const preset of presets) {
        const f = financialsFor(car, preset, params, taxConfig);
        const a = monthlyAllIn(car, optionsForPreset(car, preset), params, taxConfig);
        const at = `${car.id} @ ${preset.id}`;
        expect(f.optionsPrice, at).toBe(a.optionsPrice);
        expect(f.totalPrice, at).toBe(a.totalPrice);
        expect(f.downpayment, at).toBe(a.downpayment);
        expect(f.monthly, at).toBe(a.lease);
        expect(f.regTax, at).toBe(a.regTax);
        expect(f.annualTax, at).toBe(a.annualTax);
        expect(f.mtpl, at).toBe(a.insurance.mtplAnnual);
        expect(f.kasko, at).toBe(a.insurance.kaskoMonthly);
        expect(f.kaskoAnnual, at).toBe(a.insurance.kaskoAnnual);
        expect(f.insurance, at).toBe(a.insurance.annual);
        expect(f.insuranceKnown, at).toBe(a.insurance.known);
        expect(f.allIn, at).toBe(a.allIn);
        expect(f.totalOverTerm, at).toBe(a.totalOverTerm);
      }
    }
  });
});

// U4 (#40): every comparison row at its own car's live rate unless the user
// set one. Real catalogue, relations only.
describe("comparisonRows rates (#40 U4)", () => {
  it("each row uses effectiveInterestRate(row.car) when not overridden", () => {
    for (const preset of presets) {
      for (const row of comparisonRows(activeCars, preset, params, false, taxConfig)) {
        expect(row.fin.interestRate, `${row.car.id} @ ${preset.id}`).toBe(
          effectiveInterestRate(row.car),
        );
      }
    }
  });

  it("rows don't depend on which car is selected (params differing only in interestRate)", () => {
    const preset = presets[1];
    const a = comparisonRows(activeCars, preset, { ...params, interestRate: 3.1 }, false, taxConfig);
    const b = comparisonRows(activeCars, preset, { ...params, interestRate: 4.9 }, false, taxConfig);
    expect(a).toEqual(b);
  });

  it("with an override every row uses the user's 5.5 %", () => {
    const rows = comparisonRows(activeCars, presets[1], { ...params, interestRate: 5.5 }, true, taxConfig);
    expect(rows.map((r) => r.fin.interestRate)).toEqual(activeCars.map(() => 5.5));
  });
});
