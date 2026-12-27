import { describe, expect, it } from "vitest";
import {
  insuranceFor,
  insuranceForCurrent,
  kaskoAnnual,
  kaskoMonthly,
} from "./insurance.ts";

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

// #40: 0 or missing means "not quoted", per part; `known` needs both.
describe("insuranceFor — known flags", () => {
  it("is known when both MTPL and kasko are quoted", () => {
    const ins = insuranceFor({ mtpl: 300, kasko: 50 });
    expect(ins).toMatchObject({ mtplKnown: true, kaskoKnown: true, known: true });
    expect(ins.annual).toBe(900);
  });

  it("is partial with MTPL 0 and kasko offers (the iX3 40 shape): sums keep the known part", () => {
    // Kasko (133 + 90) / 2 = 111.5 €/mo → 1338 €/yr; MTPL 0 adds nothing.
    const ins = insuranceFor({ mtpl: 0, kaskoOffers: [133, 90] });
    expect(ins).toMatchObject({ mtplKnown: false, kaskoKnown: true, known: false });
    expect(ins.annual).toBe(1338);
  });

  it.each([
    ["nothing set", {}],
    ["empty offers", { kaskoOffers: [] }],
    ["both 0", { mtpl: 0, kasko: 0 }],
  ])("is unknown with %s, annual 0", (_name, car) => {
    const ins = insuranceFor(car);
    expect(ins).toMatchObject({ mtplKnown: false, kaskoKnown: false, known: false });
    expect(ins.annual).toBe(0);
  });

  it("is known with MTPL 156.36 and offers [89, 69] (the Tesla shape), annual 1104.36", () => {
    // 156.36 + (89 + 69) / 2 × 12 = 156.36 + 948.
    const ins = insuranceFor({ mtpl: 156.36, kaskoOffers: [89, 69] });
    expect(ins.known).toBe(true);
    expect(ins.annual).toBeCloseTo(1104.36, 9);
  });
});

describe("insuranceForCurrent — baseline mtpl annual + kasko monthly", () => {
  it("combines the default baseline to annual 834.72 / monthly 69.56", () => {
    // 149.52 + 57.1 × 12 = 149.52 + 685.2 = 834.72; / 12 = 69.56.
    const ins = insuranceForCurrent({ mtpl: 149.52, kasko: 57.1 });
    expect(ins.mtplAnnual).toBeCloseTo(149.52, 6);
    expect(ins.kaskoMonthly).toBeCloseTo(57.1, 6);
    expect(ins.kaskoAnnual).toBeCloseTo(685.2, 6);
    expect(ins.annual).toBeCloseTo(834.72, 6);
    expect(ins.monthly).toBeCloseTo(69.56, 6);
  });

  it("follows edited values as mtpl + kasko × 12", () => {
    const ins = insuranceForCurrent({ mtpl: 240, kasko: 30 });
    expect(ins.annual).toBe(600);
    expect(ins.monthly).toBe(50);
  });

  it("is 0 when both are 0", () => {
    expect(insuranceForCurrent({ mtpl: 0, kasko: 0 }).annual).toBe(0);
  });
});
