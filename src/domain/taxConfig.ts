import type { Powertrain, TaxConfig } from "./types.ts";

// Estonia Mootorsõidukimaks (motor vehicle tax) — M1 passenger cars.
// Registration fee (§190²²) and annual tax (§12). Marginal CO2 brackets +
// flat €/kg above a powertrain-dependent mass threshold.
const MASS_THRESHOLD: Record<Powertrain, number> = {
  ice: 2000,
  phev: 2200,
  ev: 2400,
};
// Mass-component caps. Fully electric cars get a higher cap; OVC-HEV (phev)
// shares the ICE cap and only differs in threshold.
// - Registration: Liiklusseadus § 190²² lg 1 p 3 (ICE + OVC-HEV: €2000) and
//   lg 8 p 2 (täiselektriline: €2200). Checked against RT terviktekst
//   111072026045 (in force 2026-10-01 – 2026-12-31).
// - Annual: Mootorsõidukimaksu seadus § 12 lg 1 p 3 (ICE + OVC-HEV: €400) and
//   lg 8 p 2 (täiselektriline: €440). Checked against RT terviktekst
//   114112025027 (in force 2026-01-01 – 2026-12-31).
const REGISTRATION_MASS_CAP: Record<Powertrain, number> = {
  ice: 2000,
  phev: 2000,
  ev: 2200,
};
const ANNUAL_MASS_CAP: Record<Powertrain, number> = {
  ice: 400,
  phev: 400,
  ev: 440,
};

export const taxConfig: TaxConfig = {
  registration: {
    base: 150,
    co2Brackets: [
      { from: 0, rate: 5 },
      { from: 117, rate: 10 },
      { from: 150, rate: 30 },
      { from: 200, rate: 50 },
    ],
    mass: { rate: 2, cap: REGISTRATION_MASS_CAP, threshold: MASS_THRESHOLD },
  },
  annual: {
    base: 50,
    co2Brackets: [
      { from: 0, rate: 0 },
      { from: 117, rate: 3.0 },
      { from: 150, rate: 3.5 },
      { from: 200, rate: 4.0 },
    ],
    mass: { rate: 0.4, cap: ANNUAL_MASS_CAP, threshold: MASS_THRESHOLD },
  },
};
