(function (CL) {
  // Sum of prices for selected options, skipping any bundled into another
  // selected tier (they're already paid for by that tier).
  function totalOptionsPrice(selectedOptions) {
    const containedBy = CL.lib.containedByMap(selectedOptions);
    return selectedOptions.reduce(
      (sum, option) =>
        option.name in containedBy ? sum : sum + option.price,
      0,
    );
  }

  function discountedBase(car) {
    return car.basePrice - car.discount;
  }

  // Total price the lessee pays for = discounted base + options +
  // Registreerimistasu (one-off registration tax). This is what drives the
  // lease calc — downpayment %, residual %, financed amount, and monthly
  // payment all key off this number. Aastamaks (annual tax) is NOT included
  // here — it's a recurring cost, shown separately.
  function totalPrice(car, selectedOptions, taxConfig) {
    const base = discountedBase(car) + totalOptionsPrice(selectedOptions);
    const regTax = taxConfig ? CL.lib.computeTaxFor(car, taxConfig.registration) : 0;
    return base + regTax;
  }

  // Standard lease formula (money-factor method).
  // depreciationFee = (financed - residual) / term
  // financeFee      = (financed + residual) * moneyFactor
  // moneyFactor     = interestRate / 2400
  function monthlyPayment(financed, residual, interestRate, term) {
    if (term <= 0) return 0;
    const depreciationFee = (financed - residual) / term;
    const financeFee = (financed + residual) * (interestRate / 2400);
    const payment = depreciationFee + financeFee;
    return payment > 0 ? payment : 0;
  }

  function leaseBreakdown(price, params) {
    const downpayment = price * (params.downpaymentPercent / 100);
    const residual = price * (params.residualPercent / 100);
    const financed = price - downpayment;
    const monthly = monthlyPayment(financed, residual, params.interestRate, params.leaseTerm);
    return { downpayment, residual, financed, monthly };
  }

  // Full financial picture for a car at a given preset (comparison table).
  // Reg tax is baked into `price` (financed alongside the car), so it's not
  // added separately to totalOverTerm — otherwise it'd double-count.
  // MTPL (liikluskindlustus) + kasko are user-supplied annual costs on the
  // car object; either can be omitted (defaults to 0) so unpopulated cars
  // don't skew the total.
  function financialsFor(car, preset, params, taxConfig) {
    const optionsPrice = CL.lib.optionsPriceFor(car, preset);
    const regTax = CL.lib.computeTaxFor(car, taxConfig.registration);
    const price = discountedBase(car) + optionsPrice + regTax;
    const { downpayment, monthly } = leaseBreakdown(price, params);
    const annualTax = CL.lib.computeTaxFor(car, taxConfig.annual);
    const mtpl = car.mtpl || 0;
    const kasko = car.kasko || 0;
    const insurance = mtpl + kasko;
    const years = params.leaseTerm / 12;
    const totalOverTerm =
      downpayment + monthly * params.leaseTerm + (annualTax + insurance) * years;
    return {
      optionsPrice,
      totalPrice: price,
      downpayment,
      monthly,
      regTax,
      annualTax,
      mtpl,
      kasko,
      insurance,
      totalOverTerm,
    };
  }

  CL.lib.totalOptionsPrice = totalOptionsPrice;
  CL.lib.discountedBase = discountedBase;
  CL.lib.totalPrice = totalPrice;
  CL.lib.monthlyPayment = monthlyPayment;
  CL.lib.leaseBreakdown = leaseBreakdown;
  CL.lib.financialsFor = financialsFor;
})(window.CarLease);
