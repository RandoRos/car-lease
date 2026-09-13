(function (CL) {
  CL.components.renderMobileBar = function (state) {
    const { esc, formatEUR, formatDelta } = CL.lib;
    const car = CL.state.selectedCar(state);
    if (!car) return "";
    const opts = CL.state.selectedOptions(state);
    const price = CL.lib.totalPrice(car, opts, CL.data.taxConfig);
    const { monthly } = CL.lib.leaseBreakdown(price, state);
    const annualTax = CL.lib.computeTaxFor(car, CL.data.taxConfig.annual);
    const monthlyDelta = monthly - CL.data.baseline.monthlyPayment;

    const deltaCls =
      monthlyDelta > 0 ? "text-red-300" : monthlyDelta < 0 ? "text-green-300" : "text-gray-400";

    return `
      <div class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-gray-900 text-white border-t border-gray-700 shadow-[0_-4px_20px_rgba(0,0,0,0.25)] px-4 py-3 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] text-gray-400 uppercase tracking-wide">${esc(car.name)} · Monthly</div>
          <div class="flex items-baseline gap-2">
            <span class="text-xl font-extrabold">${formatEUR(monthly)}</span>
            <span class="text-xs font-bold ${deltaCls}">${formatDelta(monthlyDelta)}</span>
          </div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-[11px] text-gray-400 uppercase tracking-wide">Aastamaks</div>
          <div class="text-sm font-semibold">${formatEUR(annualTax)}<span class="text-gray-400">/yr</span></div>
        </div>
      </div>
    `;
  };
})(window.CarLease);
