(function (CL) {
  // Sum a value across marginal brackets: each tier's rate applies only to
  // the portion of `value` between that tier's `from` and the next tier's.
  function bracketAmount(value, brackets) {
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
  function massAmount(mass, massCfg, powertrain) {
    const threshold =
      massCfg.threshold[powertrain] != null
        ? massCfg.threshold[powertrain]
        : massCfg.threshold.ice;
    const over = Math.max(0, mass - threshold);
    return Math.min(over * massCfg.rate, massCfg.cap);
  }

  // Compute one tax (registration or annual) for a car: base + CO2 + mass.
  function computeTaxFor(car, cfg) {
    const co2 = car.co2 || 0;
    const mass = car.mass || 0;
    const powertrain = car.powertrain || "ice";
    return (
      cfg.base +
      bracketAmount(co2, cfg.co2Brackets) +
      massAmount(mass, cfg.mass, powertrain)
    );
  }

  CL.lib.bracketAmount = bracketAmount;
  CL.lib.massAmount = massAmount;
  CL.lib.computeTaxFor = computeTaxFor;
})(window.CarLease);
