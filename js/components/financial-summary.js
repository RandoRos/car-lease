(function (CL) {
  CL.components.renderFinancialSummary = function (state) {
    const { formatEUR, formatDelta } = CL.lib;
    const car = CL.state.selectedCar(state);
    const opts = CL.state.selectedOptions(state);
    const discountedBase = CL.lib.discountedBase(car);
    const totalOptionsPrice = CL.lib.totalOptionsPrice(opts);
    const regTax = CL.lib.computeTaxFor(car, CL.data.taxConfig.registration);
    const annualTax = CL.lib.computeTaxFor(car, CL.data.taxConfig.annual);
    const mtpl = car.mtpl || 0;
    const kasko = car.kasko || 0;
    const insurance = mtpl + kasko;
    const currentMtpl = CL.data.currentCar.mtpl || 0;
    const currentKasko = CL.data.currentCar.kasko || 0;
    const currentInsurance = currentMtpl + currentKasko;
    const mtplDelta = mtpl - currentMtpl;
    const kaskoDelta = kasko - currentKasko;
    const insuranceDelta = insurance - currentInsurance;
    const deltaClsLight = (d) =>
      d > 0 ? "text-red-400" : d < 0 ? "text-green-400" : "text-gray-500";
    const deltaClsMuted = (d) =>
      d > 0 ? "text-red-300" : d < 0 ? "text-green-300" : "text-gray-500";
    // Total that drives the lease calc includes the one-off registration
    // tax — it's financed alongside the car, so it's part of the "final
    // price" the lessee pays.
    const totalPrice = discountedBase + totalOptionsPrice + regTax;
    const { downpayment, residual, financed, monthly } = CL.lib.leaseBreakdown(totalPrice, state);
    const annualTaxDelta = annualTax - CL.data.baseline.annualTax;
    const monthlyDelta = monthly - CL.data.baseline.monthlyPayment;

    const annualDeltaCls =
      annualTaxDelta > 0 ? "text-red-400" : annualTaxDelta < 0 ? "text-green-400" : "text-gray-500";
    const monthlyDeltaCls =
      monthlyDelta > 0
        ? "bg-red-500/20 text-red-200"
        : monthlyDelta < 0
          ? "bg-green-500/20 text-green-200"
          : "bg-white/10 text-blue-100";

    return `
      <div class="bg-gray-900 text-white p-5 sm:p-6 rounded-2xl shadow-xl lg:sticky lg:top-6">
        <h2 class="text-xl font-bold mb-6 border-b border-gray-700 pb-4">Financial Summary</h2>
        <div class="space-y-4 text-sm">
          <div class="flex justify-between items-center">
            <span class="text-gray-400">Base Price</span>
            <span class="font-medium">${formatEUR(car.basePrice)}</span>
          </div>
          <div class="flex justify-between items-center text-green-400">
            <span>Dealer Discount</span>
            <span>-${formatEUR(car.discount)}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-gray-400">Discounted Base</span>
            <span class="font-medium">${formatEUR(discountedBase)}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-gray-400">Total Options</span>
            <span class="font-medium text-blue-400">+${formatEUR(totalOptionsPrice)}</span>
          </div>
          <div class="flex justify-between items-center border-b border-gray-700 pb-4">
            <span class="text-gray-400 flex items-center gap-2">
              Registreerimistasu
              <span class="bg-amber-400/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide">Est.</span>
            </span>
            <span class="font-medium text-blue-400">+${formatEUR(regTax)}</span>
          </div>

          <div class="flex justify-between items-end pt-2">
            <span class="text-gray-300 font-semibold text-base">Total Vehicle Price</span>
            <span class="text-2xl font-bold text-white">${formatEUR(totalPrice)}</span>
          </div>

          <div class="mt-6 pt-6 border-t border-gray-700 space-y-4">
            <div class="flex justify-between items-center">
              <span class="text-gray-400">Downpayment (${state.downpaymentPercent}%)</span>
              <span class="font-medium">${formatEUR(downpayment)}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-gray-400">Financed Amount</span>
              <span class="font-medium">${formatEUR(financed)}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-gray-400">Residual Value (${state.residualPercent}%)</span>
              <span class="font-medium">${formatEUR(residual)}</span>
            </div>
          </div>

          <div class="mt-6 pt-6 border-t border-gray-700 space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-gray-300 font-semibold text-base flex items-center gap-2">
                Aastamaks
                <span class="bg-amber-400/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide">Est.</span>
              </span>
              <div class="flex items-baseline gap-2">
                <span class="font-medium">${formatEUR(annualTax)}</span>
                <span class="text-xs font-semibold ${annualDeltaCls}">${formatDelta(annualTaxDelta)}</span>
              </div>
            </div>
            <div class="flex justify-between items-center text-xs text-gray-500">
              <span>Based on ${car.co2} g/km CO₂ · ${car.mass} kg</span>
              <span>vs ${formatEUR(CL.data.baseline.annualTax)} now</span>
            </div>
          </div>

          <div class="mt-6 pt-6 border-t border-gray-700 space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-gray-300 font-semibold text-base flex items-center gap-2">
                Kindlustus
              </span>
              <div class="flex items-baseline gap-2">
                <span class="font-medium">${formatEUR(insurance)}<span class="text-gray-500 text-xs">/yr</span></span>
                <span class="text-xs font-semibold ${deltaClsLight(insuranceDelta)}">${formatDelta(insuranceDelta)}</span>
              </div>
            </div>
            <div class="flex justify-between items-center text-xs">
              <span class="text-gray-400">Liikluskindlustus (MTPL)</span>
              <div class="flex items-baseline gap-2">
                <span class="text-gray-300">${formatEUR(mtpl)}<span class="text-gray-500">/yr</span></span>
                <span class="font-semibold ${deltaClsMuted(mtplDelta)}">${formatDelta(mtplDelta)}</span>
              </div>
            </div>
            <div class="flex justify-between items-center text-xs">
              <span class="text-gray-400">Kasko</span>
              <div class="flex items-baseline gap-2">
                <span class="text-gray-300">${formatEUR(kasko)}<span class="text-gray-500">/yr</span></span>
                <span class="font-semibold ${deltaClsMuted(kaskoDelta)}">${formatDelta(kaskoDelta)}</span>
              </div>
            </div>
            <div class="flex justify-between items-center text-xs text-gray-500">
              <span>vs ${formatEUR(currentInsurance)}/yr now (${formatEUR(currentMtpl)} MTPL · ${formatEUR(currentKasko)} kasko)</span>
            </div>
          </div>

          <div class="mt-8 bg-gradient-to-br from-blue-600 to-blue-800 p-5 rounded-xl shadow-inner border border-blue-500/30">
            <div class="text-blue-100 text-sm font-medium mb-1 uppercase tracking-wider">Est. Monthly Payment</div>
            <div class="flex items-baseline gap-3 flex-wrap">
              <div class="text-4xl font-extrabold tracking-tight">${formatEUR(monthly)}</div>
              <span class="text-sm font-bold px-2 py-0.5 rounded-full ${monthlyDeltaCls}">${formatDelta(monthlyDelta)}/mo</span>
            </div>
            <div class="text-blue-200 text-xs mt-1">vs ${formatEUR(CL.data.baseline.monthlyPayment)} current</div>
            <div class="text-blue-200 text-xs mt-3 flex items-center">
              <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              Based on ${state.interestRate.toFixed(1)}% interest over ${state.leaseTerm} months
            </div>
          </div>
        </div>
      </div>
    `;
  };
})(window.CarLease);
