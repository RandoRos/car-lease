import { describe, expect, it } from "vitest";
import type { Car, CarOption, LeaseParams, Preset } from "./types.ts";
import {
  discountedBase,
  financialsFor,
  leaseBreakdown,
  monthlyPayment,
  totalPrice,
} from "./pricing.ts";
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
