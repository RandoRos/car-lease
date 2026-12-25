import { afterEach, describe, expect, it } from "vitest";
import { effectiveInterestRate, rates } from "./rates.ts";
import type { Car } from "./types.ts";

const original = rates.euribor3m;
afterEach(() => {
  rates.euribor3m = original;
});

describe("effectiveInterestRate", () => {
  it("adds the dealer spread to EURIBOR", () => {
    rates.euribor3m = 2.5;
    expect(effectiveInterestRate({ baseRate: 1.39 } as Car)).toBeCloseTo(3.89, 6);
  });
  it("falls back to 4.0 without a baseRate or car", () => {
    expect(effectiveInterestRate({} as Car)).toBe(4.0);
    expect(effectiveInterestRate(null)).toBe(4.0);
    expect(effectiveInterestRate(undefined)).toBe(4.0);
  });
  it("treats a zero baseRate as a real spread", () => {
    rates.euribor3m = 2;
    expect(effectiveInterestRate({ baseRate: 0 } as Car)).toBe(2);
  });
});
