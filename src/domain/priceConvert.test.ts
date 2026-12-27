import { describe, expect, it } from "vitest";
import { deToEe } from "./priceConvert.ts";

// configure.bmw.ee (EE configurator) prices read on 2026-12-26/27 for the
// BMW i3 (i3 40 / i3 50 xDrive) against the BMW.de i3 Preisliste (Ausgabe 1,
// 30.09.2026). Paint and base prices are never converted; they're here to
// show why.
const evidence: { code: string; option: string; de: number; ee: number }[] = [
  { code: "337", option: "M Sportpaket", de: 3800, ee: 3960 },
  { code: "33B", option: "M Sportpaket Pro", de: 6870, ee: 7160 },
  { code: "7EW", option: "Innovationspaket", de: 1900, ee: 1980 },
  { code: "3DP", option: "Iconic Glow", de: 920, ee: 960 },
  { code: "316", option: "Heckklappe", de: 450, ee: 470 },
  { code: "2VF", option: "Adaptives M Fahrwerk", de: 850, ee: 890 },
  { code: "4U6", option: "AC-Laden Professional", de: 740, ee: 780 },
  { code: "6D5", option: "Digital Premium", de: 480, ee: 510 },
  { code: "4FM", option: "Multifunktionssitze", de: 860, ee: 900 },
  { code: "248", option: "Lenkradheizung", de: 320, ee: 340 },
  { code: "SFI7", option: "Contemporary, with M Sport", de: 300, ee: 320 },
  { code: "70B", option: "M Lenkrad, with M Sport", de: 100, ee: 110 },
];
const nearMisses = [
  { code: "408", option: "Panoramadach", de: 1420, ee: 1481, rule: 1480 },
  { code: "3T5", option: '21" Trigon', de: 2150, ee: 2251, rule: 2250 },
];
const misses = [
  { code: "5DW", option: "Parking Assistant Professional", de: 950, ee: 890, rule: 990 },
  { code: "C89", option: "M Le Castellet Blau, with M Sport", de: 990, ee: 1110, rule: 1040 },
];

describe("deToEe", () => {
  it.each(evidence)("$code $option: $de € DE → $ee € EE (exact)", ({ de, ee }) => {
    expect(deToEe(de)).toBe(ee);
  });
  it.each(nearMisses)("$code $option: rule $rule €, configurator $ee € (1 € off)", ({ de, ee, rule }) => {
    expect(deToEe(de)).toBe(rule);
    expect(ee - rule).toBe(1);
  });
  it.each(misses)("$code $option: rule $rule € ≠ configurator $ee €, so never converted", ({ de, ee, rule }) => {
    expect(deToEe(de)).toBe(rule);
    expect(deToEe(de)).not.toBe(ee);
  });
  it("base prices don't follow it (i3 40: DE 59 900 € vs EE offer 61 400 €)", () => {
    expect(deToEe(59900)).not.toBe(61400);
  });
  it("rounds up to 10 €, and an exact multiple stays", () => {
    expect(deToEe(119)).toBe(130); // 119 × 124 / 119 = 124.00 → 130
    expect(deToEe(595)).toBe(620); // exactly 620.00
    expect(deToEe(1190)).toBe(1240); // exactly 1240.00
    expect(deToEe(1000)).toBe(1050); // 1042.02
    expect(deToEe(0)).toBe(0);
  });
  it("works in integer cents (no float drift) and accepts cents", () => {
    // 840.34 € net-looking input: 840.34 × 124 / 119 = 875.65 → 880.
    expect(deToEe(840.34)).toBe(880);
    // 0.1 + 0.2 style inputs don't round up an exact multiple.
    expect(deToEe(1190.0000000001)).toBe(1240);
  });
  it("rejects negative or non-finite input", () => {
    expect(() => deToEe(-1)).toThrow(RangeError);
    expect(() => deToEe(Number.NaN)).toThrow(RangeError);
  });
});
