(function (CL) {
  // Reference interest rates used to compute the effective lease APR.
  //
  //   effective rate = car.baseRate (dealer spread) + euribor3m
  //
  // Update `euribor3m` manually every month or so — EURIBOR only publishes
  // on business days ~11:00 CET and moves slowly, so a monthly refresh is
  // fine for a personal calculator. Source: https://www.euribor-rates.eu/
  //
  // Later we could swap this for a fetched value from a Vercel serverless
  // endpoint (/api/euribor) — see CLAUDE.md.
  CL.data.rates = {
    euribor3m: 2.51, // €URIBOR 3M in percent — ECB monthly, 2026-08
    euribor3mUpdated: "2026-08", // ISO date/month — when you last synced this
  };

  // Compute the effective interest rate (percent) for a car. Falls back to
  // 4.0 when a car has no baseRate — matches the historical default.
  CL.data.effectiveInterestRate = function (car) {
    if (!car || car.baseRate == null) return 4.0;
    return car.baseRate + (CL.data.rates.euribor3m || 0);
  };
})(window.CarLease);
