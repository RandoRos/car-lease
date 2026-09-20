(function (CL) {
  // Your current car — fill this in with your real numbers so the app can
  // compare a configured lease against what you already pay today. Every
  // field is a plain number (EUR); leave 0 if you don't have that cost.
  //
  // Monthly fields are €/month, yearly fields are €/year. Combined totals
  // are derived automatically in the TCO section — no need to sum by hand.
  CL.data.currentCar = {
    label: "My current car", // shown as the row title

    // Lease / loan payment. If you own outright, leave 0.
    monthlyPayment: 614,

    // Estonia motor vehicle tax (Mootorsõidukimaks). One-off registration
    // tax is not relevant for a car you already own.
    annualTax: 245,

    // Insurance (annual quotes).
    mtpl: 0, // Liikluskindlustus, €/yr
    kasko: 57.10, // Kasko, €/yr

    // Running costs — rough monthly averages.
    fuelPerMonth: 0, // fuel or charging, €/mo
    maintenancePerMonth: 0, // service, tyres, wear items amortised, €/mo
    otherPerMonth: 0, // parking, tolls, anything else recurring, €/mo
  };

  // Backwards-compat alias — the summary/mobile-bar delta lines expect
  // `.baseline.annualTax` and `.baseline.monthlyPayment`. Drop this once
  // those two components are updated to read `currentCar` directly.
  CL.data.baseline = {
    annualTax: CL.data.currentCar.annualTax,
    monthlyPayment: CL.data.currentCar.monthlyPayment,
  };
})(window.CarLease);
