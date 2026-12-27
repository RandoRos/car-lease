import { describe, expect, it } from "vitest";
import type { Car } from "./types.ts";
import { bracketAmount, computeTaxFor, massAmount } from "./tax.ts";
import { taxConfig } from "./taxConfig.ts";

function makeCar(partial: Partial<Car>): Car {
  return {
    id: "test",
    brand: "Test",
    name: "Test",
    basePrice: 0,
    discount: 0,
    powertrain: "ice",
    fuel: "petrol",
    co2: 0,
    mass: 0,
    powerKw: 0,
    ...partial,
  };
}

describe("bracketAmount (marginal CO2 brackets)", () => {
  const brackets = taxConfig.registration.co2Brackets;

  it("is 0 at or below the first threshold boundary", () => {
    expect(bracketAmount(0, brackets)).toBe(0);
  });

  it("charges only the portion within each tier", () => {
    // 117 g: entirely in the [0,117) tier at rate 5 → 117 * 5 = 585.
    expect(bracketAmount(117, brackets)).toBe(585);
  });

  it("sums across multiple tiers marginally", () => {
    // 150 g: 117*5 (tier1) + 33*10 (tier2 [117,150)) = 585 + 330 = 915.
    expect(bracketAmount(150, brackets)).toBe(915);
  });

  it("applies the top open-ended tier above the last boundary", () => {
    // 210 g: 585 + 330 + 50*30 (tier3 [150,200)) + 10*50 (tier4 [200,∞))
    //      = 585 + 330 + 1500 + 500 = 2915.
    expect(bracketAmount(210, brackets)).toBe(2915);
  });
});

describe("massAmount (powertrain-dependent threshold, capped)", () => {
  const cfg = taxConfig.registration.mass;

  it("is 0 below the powertrain threshold", () => {
    expect(massAmount(1900, cfg, "ice")).toBe(0);
    expect(massAmount(2100, cfg, "phev")).toBe(0);
    expect(massAmount(2300, cfg, "ev")).toBe(0);
  });

  it("charges €/kg above the threshold", () => {
    // ice threshold 2000; 2500 → 500 kg * 2 = 1000.
    expect(massAmount(2500, cfg, "ice")).toBe(1000);
  });

  it("uses the higher PHEV/EV thresholds", () => {
    // phev threshold 2200; 2500 → 300 kg * 2 = 600.
    expect(massAmount(2500, cfg, "phev")).toBe(600);
    // ev threshold 2400; 2500 → 100 kg * 2 = 200.
    expect(massAmount(2500, cfg, "ev")).toBe(200);
  });

  it("caps the mass charge", () => {
    // ice: 4000 kg → 2000 kg over * 2 = 4000, capped at 2000.
    expect(massAmount(4000, cfg, "ice")).toBe(2000);
  });
});

describe("computeTaxFor — verified reference cars", () => {
  // BMW X3 M50: ice, co2 177, mass 2625.
  // Verified against the official calculator, registration €3125
  // (.kiro/steering/domain.md).
  const x3m50 = makeCar({ powertrain: "ice", co2: 177, mass: 2625 });

  it("matches the verified X3 M50 registration (3125)", () => {
    expect(computeTaxFor(x3m50, taxConfig.registration)).toBe(3125);
  });

  it("computes the X3 M50 annual tax from the same config", () => {
    expect(computeTaxFor(x3m50, taxConfig.annual)).toBe(493.5);
  });

  // BMW X3 30e: phev, co2 65, mass 2710.
  const x3_30e = makeCar({ powertrain: "phev", co2: 65, mass: 2710 });

  it("computes the X3 30e annual tax as the config currently yields", () => {
    // NOTE: this is what the current brackets produce (base 50 + 0 CO2 +
    // (2710-2200)*0.4 = 204 → 254). The official calculator puts it
    // at €223.28 for this car, so the annual PHEV figure is a KNOWN
    // discrepancy in the pre-existing data, not the port. This test pins the
    // current behavior; revisit the annual mass rate/threshold separately.
    expect(computeTaxFor(x3_30e, taxConfig.annual)).toBe(254);
  });
});

describe("per-powertrain mass caps (LS § 190²², MSMS § 12)", () => {
  // CO2 0 isolates base + mass, so the expected totals show the cap directly.
  const heavyEv = makeCar({ powertrain: "ev", fuel: "electric", mass: 4000 });
  const heavyIce = makeCar({ powertrain: "ice", fuel: "petrol", mass: 4000 });
  const heavyPhev = makeCar({ powertrain: "phev", fuel: "phev", mass: 4500 });

  it("caps a heavy EV at €2200 registration / €440 annual", () => {
    // reg: (4000-2400)*2 = 3200 → 2200; annual: 1600*0.4 = 640 → 440.
    expect(massAmount(4000, taxConfig.registration.mass, "ev")).toBe(2200);
    expect(massAmount(4000, taxConfig.annual.mass, "ev")).toBe(440);
    expect(computeTaxFor(heavyEv, taxConfig.registration)).toBe(150 + 2200);
    expect(computeTaxFor(heavyEv, taxConfig.annual)).toBe(50 + 440);
  });

  it("caps a heavy ICE at €2000 registration / €400 annual", () => {
    // reg: (4000-2000)*2 = 4000 → 2000; annual: 2000*0.4 = 800 → 400.
    expect(massAmount(4000, taxConfig.registration.mass, "ice")).toBe(2000);
    expect(massAmount(4000, taxConfig.annual.mass, "ice")).toBe(400);
    expect(computeTaxFor(heavyIce, taxConfig.registration)).toBe(150 + 2000);
    expect(computeTaxFor(heavyIce, taxConfig.annual)).toBe(50 + 400);
  });

  it("keeps OVC-HEV (phev) on the ICE caps", () => {
    // reg: (4500-2200)*2 = 4600 → 2000; annual: 2300*0.4 = 920 → 400.
    expect(computeTaxFor(heavyPhev, taxConfig.registration)).toBe(150 + 2000);
    expect(computeTaxFor(heavyPhev, taxConfig.annual)).toBe(50 + 400);
  });

  it("lets an EV mass charge pass the old €2000 cap up to €2200", () => {
    const cfg = taxConfig.registration.mass;
    // 3500 kg: 1100 kg over * 2 = 2200, exactly the EV cap.
    expect(massAmount(3500, cfg, "ev")).toBe(2200);
    // 3450 kg: 1050 kg over * 2 = 2100, above the ICE cap, below the EV cap.
    expect(massAmount(3450, cfg, "ev")).toBe(2100);
  });

  it("leaves uncapped EVs unchanged (GLC 300 EQ-like, 3030 kg)", () => {
    expect(massAmount(3030, taxConfig.registration.mass, "ev")).toBe(1260);
    expect(massAmount(3030, taxConfig.annual.mass, "ev")).toBeCloseTo(252);
  });

  it("still accepts a single numeric cap for every powertrain", () => {
    const numeric = { ...taxConfig.registration.mass, cap: 1000 };
    expect(massAmount(4000, numeric, "ice")).toBe(1000);
    expect(massAmount(4000, numeric, "phev")).toBe(1000);
    expect(massAmount(4000, numeric, "ev")).toBe(1000);
    // Below the cap the numeric form behaves as before.
    expect(massAmount(2100, numeric, "ice")).toBe(200);
  });
});
