(function (CL) {
  function buildRows(state) {
    const preset = CL.data.presets.find((p) => p.id === state.comparePreset) || CL.data.presets[0];
    const rows = CL.data.cars.map((car) => ({
      car,
      fin: CL.lib.financialsFor(car, preset, state, CL.data.taxConfig),
    }));
    rows.sort((a, b) => a.fin.monthly - b.fin.monthly);
    const metrics = ["monthly", "totalOverTerm", "regTax", "annualTax"];
    const max = {};
    for (const m of metrics) max[m] = Math.max(1, ...rows.map((r) => r.fin[m]));
    const minMonthly = Math.min(...rows.map((r) => r.fin.monthly));
    const maxMonthly = Math.max(...rows.map((r) => r.fin.monthly));
    for (const r of rows) {
      r.bars = {};
      for (const m of metrics) r.bars[m] = (r.fin[m] / max[m]) * 100;
      r.isCheapest = r.fin.monthly === minMonthly;
      r.isPriciest = r.fin.monthly === maxMonthly;
    }
    return rows;
  }

  CL.components.renderComparison = function (state) {
    const { esc, formatEUR, fuelInfo } = CL.lib;
    const rows = buildRows(state);
    const selectedId = state.selectedCarId;

    const presetButtons = CL.data.presets
      .map(
        (preset) => `
      <button type="button" data-action="setComparePreset" data-preset="${esc(preset.id)}"
        class="px-3 py-1.5 text-xs font-semibold rounded-full border transition-all duration-200 ${
          state.comparePreset === preset.id
            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
            : "bg-white text-gray-600 border-gray-200 hover:border-blue-400 hover:text-blue-600"
        }">${esc(preset.label)}</button>
    `,
      )
      .join("");

    const bodyRows = rows
      .map((row) => {
        const fuel = fuelInfo(row.car);
        const rowCls = row.car.id === selectedId ? "bg-blue-50/60" : "hover:bg-gray-50";
        const monthlyBarCls = row.isCheapest ? "bg-green-500" : row.isPriciest ? "bg-red-400" : "bg-blue-500";
        return `
        <tr class="border-t border-gray-100 transition-colors ${rowCls}">
          <td class="py-3 pr-3 align-middle">
            <button type="button" data-action="selectCar" data-car-id="${esc(row.car.id)}" class="text-left group">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full shrink-0 ${fuel.badge}"></span>
                <span class="font-semibold text-gray-900 group-hover:text-blue-600 group-hover:underline">${esc(row.car.name)}</span>
                ${
                  row.isCheapest
                    ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-100 text-green-700">Cheapest</span>`
                    : row.isPriciest
                      ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">Priciest</span>`
                      : ""
                }
              </div>
              <div class="text-xs text-gray-400 mt-0.5">${row.car.co2} g/km · ${row.car.mass} kg</div>
            </button>
          </td>
          <td class="py-3 px-3 align-middle min-w-[120px]">
            <div class="font-bold text-gray-900 text-right">${formatEUR(row.fin.monthly)}</div>
            <div class="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div class="h-full rounded-full ${monthlyBarCls}" style="width: ${row.bars.monthly}%"></div>
            </div>
          </td>
          <td class="py-3 px-3 align-middle min-w-[140px]">
            <div class="font-medium text-gray-700">${formatEUR(row.fin.totalOverTerm)}</div>
            <div class="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div class="h-full rounded-full bg-gray-400" style="width: ${row.bars.totalOverTerm}%"></div>
            </div>
          </td>
          <td class="py-3 px-3 align-middle text-right text-gray-600 whitespace-nowrap">${formatEUR(row.fin.regTax)}</td>
          <td class="py-3 px-3 align-middle text-right text-gray-600 whitespace-nowrap">
            ${formatEUR(row.fin.annualTax)}<span class="text-gray-400 text-xs">/yr</span>
          </td>
          <td class="py-3 px-3 align-middle text-right whitespace-nowrap ${row.fin.insurance === 0 ? "text-gray-300" : "text-gray-600"}">
            ${formatEUR(row.fin.insurance)}<span class="text-gray-400 text-xs">/yr</span>
          </td>
        </tr>
      `;
      })
      .join("");

    return `
      <div class="mt-6 space-y-6">
        <div class="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 class="text-xl font-semibold text-gray-800">Model Comparison</h2>
            <div class="flex items-center gap-2">
              <span class="text-xs text-gray-500 hidden sm:inline">Priced at</span>
              <div class="flex gap-1">${presetButtons}</div>
            </div>
          </div>
          <div class="overflow-x-auto -mx-1">
            <table class="w-full text-sm border-collapse">
              <thead>
                <tr class="text-left text-xs text-gray-400 uppercase tracking-wider">
                  <th class="py-2 pr-3 font-semibold">Model</th>
                  <th class="py-2 px-3 font-semibold text-right whitespace-nowrap">€ / mo</th>
                  <th class="py-2 px-3 font-semibold">Total over term</th>
                  <th class="py-2 px-3 font-semibold text-right whitespace-nowrap">Reg. tax</th>
                  <th class="py-2 px-3 font-semibold text-right whitespace-nowrap">Annual</th>
                  <th class="py-2 px-3 font-semibold text-right whitespace-nowrap">Insurance</th>
                </tr>
              </thead>
              <tbody>${bodyRows}</tbody>
            </table>
          </div>
          <p class="text-xs text-gray-400 mt-3">
            All figures at current lease terms (${state.downpaymentPercent}% down · ${state.interestRate.toFixed(1)}% · ${state.residualPercent}% residual · ${state.leaseTerm} mo).
            &ldquo;Total over term&rdquo; = downpayment + all monthly payments + one-off registration tax + (annual tax + insurance) across the term.
          </p>
        </div>
      </div>
    `;
  };
})(window.CarLease);
