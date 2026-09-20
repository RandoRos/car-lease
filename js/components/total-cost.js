(function (CL) {
  // Total Cost of Ownership — configured car vs your current car, expressed
  // as both monthly (all recurring cost pro-rated to one month) and yearly
  // (×12) so the numbers can be read either way.
  //
  // Configured side sums: lease monthly + (annual tax + mtpl + kasko) / 12.
  //   Fuel / maintenance / other aren't modelled per-configured-car yet —
  //   add fields on the car object and extend here if needed.
  // Current side sums: monthlyPayment + all monthly running costs +
  //   (annualTax + mtpl + kasko) / 12.

  function computeConfigured(state) {
    const car = CL.state.selectedCar(state);
    const opts = CL.state.selectedOptions(state);
    const price = CL.lib.totalPrice(car, opts, CL.data.taxConfig);
    const { monthly } = CL.lib.leaseBreakdown(price, state);
    const annualTax = CL.lib.computeTaxFor(car, CL.data.taxConfig.annual);
    const mtpl = car.mtpl || 0;
    const kasko = car.kasko || 0;
    const insurance = mtpl + kasko;
    const monthlyTotal = monthly + (annualTax + insurance) / 12;
    return {
      label: car.name,
      lease: monthly,
      annualTax,
      mtpl,
      kasko,
      insurance,
      fuel: 0,
      maintenance: 0,
      other: 0,
      monthly: monthlyTotal,
      yearly: monthlyTotal * 12,
    };
  }

  function computeCurrent() {
    const c = CL.data.currentCar || {};
    const lease = c.monthlyPayment || 0;
    const annualTax = c.annualTax || 0;
    const mtpl = c.mtpl || 0;
    const kasko = c.kasko || 0;
    const insurance = mtpl + kasko;
    const fuel = c.fuelPerMonth || 0;
    const maintenance = c.maintenancePerMonth || 0;
    const other = c.otherPerMonth || 0;
    const monthlyTotal = lease + fuel + maintenance + other + (annualTax + insurance) / 12;
    return {
      label: c.label || "Current car",
      lease,
      annualTax,
      mtpl,
      kasko,
      insurance,
      fuel,
      maintenance,
      other,
      monthly: monthlyTotal,
      yearly: monthlyTotal * 12,
    };
  }

  function line(label, value) {
    const { formatEUR } = CL.lib;
    return `
      <div class="flex justify-between text-xs">
        <span class="text-gray-500">${label}</span>
        <span class="text-gray-700 font-medium">${formatEUR(value)}</span>
      </div>
    `;
  }

  function renderCard(row, deltaVsMonthly, deltaVsYearly, isConfigured) {
    const { formatEUR, formatDelta } = CL.lib;
    const monthlyCls = deltaVsMonthly == null
      ? ""
      : deltaVsMonthly > 0
        ? "text-red-600"
        : deltaVsMonthly < 0
          ? "text-green-600"
          : "text-gray-400";
    const yearlyCls = monthlyCls;
    const tag = isConfigured
      ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 uppercase">Configured</span>`
      : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 uppercase">Current</span>`;
    return `
      <div class="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-3">
        <div class="flex items-center justify-between">
          <span class="font-semibold text-gray-900">${row.label}</span>
          ${tag}
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="p-3 rounded-lg bg-white border border-gray-100">
            <div class="text-[10px] uppercase tracking-wider text-gray-400">Per month</div>
            <div class="text-2xl font-extrabold text-gray-900 mt-0.5">${formatEUR(row.monthly)}</div>
            ${deltaVsMonthly == null ? "" : `<div class="text-xs font-semibold mt-0.5 ${monthlyCls}">${formatDelta(deltaVsMonthly)}/mo vs current</div>`}
          </div>
          <div class="p-3 rounded-lg bg-white border border-gray-100">
            <div class="text-[10px] uppercase tracking-wider text-gray-400">Per year</div>
            <div class="text-2xl font-extrabold text-gray-900 mt-0.5">${formatEUR(row.yearly)}</div>
            ${deltaVsYearly == null ? "" : `<div class="text-xs font-semibold mt-0.5 ${yearlyCls}">${formatDelta(deltaVsYearly)}/yr vs current</div>`}
          </div>
        </div>
        <div class="pt-2 border-t border-gray-200 space-y-1">
          ${line("Lease / loan (€/mo)", row.lease)}
          ${line("Aastamaks (€/yr)", row.annualTax)}
          ${line("Liikluskindlustus (€/yr)", row.mtpl)}
          ${line("Kasko (€/yr)", row.kasko)}
          ${row.fuel > 0 ? line("Fuel / charging (€/mo)", row.fuel) : ""}
          ${row.maintenance > 0 ? line("Maintenance (€/mo)", row.maintenance) : ""}
          ${row.other > 0 ? line("Other (€/mo)", row.other) : ""}
        </div>
      </div>
    `;
  }

  CL.components.renderTco = function (state) {
    const configured = computeConfigured(state);
    const current = computeCurrent();
    const deltaMonthly = configured.monthly - current.monthly;
    const deltaYearly = configured.yearly - current.yearly;

    return `
      <div class="mt-6 bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 class="text-xl font-semibold text-gray-800">Total Cost of Ownership</h2>
            <p class="text-xs text-gray-500 mt-1">All recurring costs pro-rated. Edit your current-car numbers in <code class="text-gray-600">js/data/current-car.js</code>.</p>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${renderCard(configured, deltaMonthly, deltaYearly, true)}
          ${renderCard(current, null, null, false)}
        </div>
      </div>
    `;
  };
})(window.CarLease);
