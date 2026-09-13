(function (CL) {
  // Estonia Mootorsõidukimaks (motor vehicle tax) — M1 passenger cars.
  // Registration fee (§190²²) and annual tax (§12). Marginal CO2 brackets +
  // flat €/kg above a powertrain-dependent mass threshold.
  const MASS_THRESHOLD = { ice: 2000, phev: 2200, ev: 2400 };

  CL.data.taxConfig = {
    registration: {
      base: 150,
      co2Brackets: [
        { from: 0, rate: 5 },
        { from: 117, rate: 10 },
        { from: 150, rate: 30 },
        { from: 200, rate: 50 },
      ],
      mass: { rate: 2, cap: 2000, threshold: MASS_THRESHOLD },
    },
    annual: {
      base: 50,
      co2Brackets: [
        { from: 0, rate: 0 },
        { from: 117, rate: 3.0 },
        { from: 150, rate: 3.5 },
        { from: 200, rate: 4.0 },
      ],
      mass: { rate: 0.4, cap: 400, threshold: MASS_THRESHOLD },
    },
  };

  // Reference values (user's current deal) shown as delta baselines.
  CL.data.baseline = {
    annualTax: 245,
    monthlyPayment: 614,
  };
})(window.CarLease);
