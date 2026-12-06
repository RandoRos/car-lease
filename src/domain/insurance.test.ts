import { describe, expect, it } from "vitest";
import { insuranceFor, kaskoAnnual, kaskoMonthly } from "./insurance.ts";

describe("kaskoMonthly / kaskoAnnual", () => {
  it("uses the single kasko value when no offers", () => {
    expect(kaskoMonthly({ kasko: 57.1 })).toBeCloseTo(57.1, 6);
    expect(kaskoAnnual({ kasko: 57.1 })).toBeCloseTo(685.2, 6);
  });

  it("averages the offers when present (monthly €)", () => {
    // (40 + 50 + 60) / 3 = 50.
    expect(kaskoMonthly({ kaskoOffers: [40, 50, 60] })).toBe(50);
    expect(kaskoAnnual({ kaskoOffers: [40, 50, 60] })).toBe(600);
  });

  it("offers override the single kasko value", () => {
    expect(kaskoMonthly({ kasko: 999, kaskoOffers: [40, 60] })).toBe(50);
  });

  it("is 0 when neither is set, and treats an empty offers array as unset", () => {
    expect(kaskoMonthly({})).toBe(0);
    expect(kaskoMonthly({ kaskoOffers: [] })).toBe(0);
    expect(kaskoMonthly({ kasko: 30, kaskoOffers: [] })).toBe(30);
  });
});

describe("insuranceFor — MTPL annual + kasko monthly combine to annual", () => {
  it("annual = mtpl(annual) + kasko(monthly)*12", () => {
    const ins = insuranceFor({ mtpl: 300, kasko: 50 });
    expect(ins.mtplAnnual).toBe(300);
    expect(ins.kaskoMonthly).toBe(50);
    expect(ins.kaskoAnnual).toBe(600);
    expect(ins.annual).toBe(900);
    expect(ins.monthly).toBe(75);
  });

  it("uses averaged offers for kasko", () => {
    const ins = insuranceFor({ mtpl: 0, kaskoOffers: [80, 100] });
    expect(ins.kaskoMonthly).toBe(90);
    expect(ins.annual).toBe(1080);
  });
});
