import type { Car, Co2Bracket, MassConfig, Powertrain, TaxRule } from "./types.ts";

// Sum a value across marginal brackets: each tier's rate applies only to the
// portion of `value` between that tier's `from` and the next tier's.
export function bracketAmount(value: number, brackets: Co2Bracket[]): number {
  let total = 0;
  for (let i = 0; i < brackets.length; i++) {
    const from = brackets[i].from;
    if (value <= from) break;
    const to = i + 1 < brackets.length ? brackets[i + 1].from : Infinity;
    const portion = Math.min(value, to) - from;
    total += portion * brackets[i].rate;
  }
  return total;
}

// Flat €/kg on täismass above a powertrain-dependent threshold, capped.
export function massAmount(
  mass: number,
  massCfg: MassConfig,
  powertrain: Powertrain,
): number {
  const threshold =
    massCfg.threshold[powertrain] != null
      ? massCfg.threshold[powertrain]
      : massCfg.threshold.ice;
  const cap =
    typeof massCfg.cap === "number"
      ? massCfg.cap
      : (massCfg.cap[powertrain] ?? massCfg.cap.ice);
  const over = Math.max(0, mass - threshold);
  return Math.min(over * massCfg.rate, cap);
}

// Compute one tax (registration or annual) for a car: base + CO2 + mass.
export function computeTaxFor(car: Car, cfg: TaxRule): number {
  const co2 = car.co2 || 0;
  const mass = car.mass || 0;
  const powertrain: Powertrain = car.powertrain || "ice";
  return (
    cfg.base +
    bracketAmount(co2, cfg.co2Brackets) +
    massAmount(mass, cfg.mass, powertrain)
  );
}
