import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Car, LeaseParams, Preset } from "./types.ts";
import { rates } from "./rates.ts";
import { taxConfig } from "./taxConfig.ts";
import {
  comparisonRows,
  DEFAULT_SORT,
  sortRows,
  type ComparisonRow,
  type SortKey,
} from "./comparison.ts";

// Synthetic cars (see pricing.test.ts "monthlyAllIn"): basePrice 50 000, ice,
// CO2 100, mass 2100 → regTax 850, price 50 850, Aastamaks 90. EURIBOR 2.5,
// default terms 10 % down, 40 % residual, 60 mo; depreciation 423.75 €/mo and
// finance (45 765 + 20 340) × rate / 2400.
const params: LeaseParams = {
  downpaymentPercent: 10,
  interestRate: 4,
  residualPercent: 40,
  leaseTerm: 60,
};
const required: Preset = { id: "required", label: "Required", includes: () => true };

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

// | Car | Rate  | Insurance €/yr          | €/mo   | Total over term |
// | A   | 3.5 % | 300 + 50 × 12 = 900     | 520.15 | 41 244.19       |
// | A2  | 3 %   | 300 + 200 × 12 = 2700   | 506.38 | 49 417.88       |
// | D   | 4.5 % | 900                     | 547.70 | 42 896.81       |
// | B   | 4.5 % | not quoted              | 547.70 | 38 396.81       |
// Total = 5085 + lease × 60 + (90 + insurance) × 5.
const A = makeCar({ id: "A", baseRate: 1, mtpl: 300, kasko: 50 });
const A2 = makeCar({ id: "A2", baseRate: 0.5, mtpl: 300, kasko: 200 });
const D = makeCar({ id: "D", baseRate: 2, mtpl: 300, kasko: 50 });
const B = makeCar({ id: "B", baseRate: 2 });

const savedEuribor = rates.euribor3m;
beforeEach(() => {
  rates.euribor3m = 2.5;
});
afterEach(() => {
  rates.euribor3m = savedEuribor;
});

const rowsOf = (cars: Car[]) => comparisonRows(cars, required, params, false, taxConfig);
const ids = (rows: readonly ComparisonRow[]) => rows.map((r) => r.car.id);
const badges = (rows: readonly ComparisonRow[]) =>
  Object.fromEntries(rows.map((r) => [r.car.id, r.badge]));

describe("comparisonRows", () => {
  it("prices each car at its own rate and keeps catalogue order", () => {
    const rows = rowsOf([A, A2, D, B]);
    expect(ids(rows)).toEqual(["A", "A2", "D", "B"]);
    expect(rows.map((r) => r.fin.interestRate)).toEqual([3.5, 3, 4.5, 4.5]);
    const [a, a2, d, b] = rows.map((r) => r.fin);
    expect(a.lease).toBeCloseTo(520.153125, 9);
    expect(a.totalOverTerm).toBeCloseTo(41244.1875, 6);
    // 423.75 + 66 105 × 3 / 2400 = 506.38125; 5085 + 30 382.875 + 2790 × 5.
    expect(a2.lease).toBeCloseTo(506.38125, 9);
    expect(a2.totalOverTerm).toBeCloseTo(49417.875, 6);
    // 423.75 + 66 105 × 4.5 / 2400 = 547.696875; 5085 + 32 861.8125 + 990 × 5.
    expect(d.lease).toBeCloseTo(547.696875, 9);
    expect(d.totalOverTerm).toBeCloseTo(42896.8125, 6);
    // Same lease as D, only Aastamaks 90 × 5 on top.
    expect(b.totalOverTerm).toBeCloseTo(38396.8125, 6);
  });

  it("ranks by total over term, not €/mo: A Cheapest, A2 Priciest", () => {
    // By €/mo A2 (506.38) would be cheapest.
    expect(badges(rowsOf([A, A2, D, B]))).toEqual({
      A: "cheapest",
      A2: "priciest",
      D: null,
      B: null,
    });
  });

  it("gives no badge to a car without full insurance quotes, even with the lowest total", () => {
    const rows = rowsOf([A, A2, D, B]);
    const lowest = [...rows].sort((x, y) => x.fin.totalOverTerm - y.fin.totalOverTerm)[0];
    expect(lowest.car.id).toBe("B");
    expect(lowest.badge).toBeNull();
    // A partial quote (MTPL missing) doesn't count either.
    const partial = makeCar({ id: "P", baseRate: 1, kasko: 10 });
    expect(badges(rowsOf([A, A2, partial]))).toEqual({ A: "cheapest", A2: "priciest", P: null });
  });

  it("shows no badges with fewer than two fully quoted cars", () => {
    expect(badges(rowsOf([A, B]))).toEqual({ A: null, B: null });
    expect(badges(rowsOf([B]))).toEqual({ B: null });
  });

  it("ties all get the badge", () => {
    const A3 = makeCar({ ...A, id: "A3" });
    expect(badges(rowsOf([A, A3, A2]))).toEqual({ A: "cheapest", A3: "cheapest", A2: "priciest" });
  });

  it("uses the user's rate for every car when overridden", () => {
    const rows = comparisonRows([A, A2, D, B], required, { ...params, interestRate: 5.5 }, true, taxConfig);
    expect(rows.every((r) => r.fin.interestRate === 5.5)).toBe(true);
    // 423.75 + 66 105 × 5.5 / 2400.
    expect(rows[0].fin.lease).toBeCloseTo(575.240625, 9);
  });
});

describe("sortRows", () => {
  const rows = () => rowsOf([A, A2, D, B]);

  it("DEFAULT_SORT is total over term, ascending", () => {
    expect(DEFAULT_SORT).toEqual({ key: "totalOverTerm", dir: "ascending" });
    expect(ids(sortRows(rows(), DEFAULT_SORT.key, DEFAULT_SORT.dir))).toEqual(["B", "A", "D", "A2"]);
  });

  // D and B share a lease (547.70); A, D and B share regTax and Aastamaks.
  const cases: [SortKey, string[], string[]][] = [
    ["lease", ["A2", "A", "D", "B"], ["D", "B", "A", "A2"]],
    // allIn: A 602.65, A2 738.88, D 630.20, B 555.20.
    ["allIn", ["B", "A", "D", "A2"], ["A2", "D", "A", "B"]],
    ["totalOverTerm", ["B", "A", "D", "A2"], ["A2", "D", "A", "B"]],
    ["regTax", ["A", "A2", "D", "B"], ["A", "A2", "D", "B"]],
    ["annualTax", ["A", "A2", "D", "B"], ["A", "A2", "D", "B"]],
    // A and D tie at 900; B (not quoted) is last both ways.
    ["insurance", ["A", "D", "A2", "B"], ["A2", "A", "D", "B"]],
  ];
  it.each(cases)("by %s, both directions; ties keep input order", (key, asc, desc) => {
    expect(ids(sortRows(rows(), key, "ascending"))).toEqual(asc);
    expect(ids(sortRows(rows(), key, "descending"))).toEqual(desc);
  });

  it("puts unquoted and partial rows last by insurance, in input order", () => {
    const P = makeCar({ id: "P", baseRate: 1, kasko: 500 }); // partial, largest sum
    const list = rowsOf([B, P, A, A2]);
    expect(ids(sortRows(list, "insurance", "ascending"))).toEqual(["A", "A2", "B", "P"]);
    expect(ids(sortRows(list, "insurance", "descending"))).toEqual(["A2", "A", "B", "P"]);
  });

  it("does not mutate its input", () => {
    const list = rows();
    sortRows(list, "lease", "descending");
    expect(ids(list)).toEqual(["A", "A2", "D", "B"]);
  });
});
