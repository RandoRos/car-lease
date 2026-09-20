(function (CL) {
  // Rendered ONCE at mount time — the sliders stay put across state changes
  // so mid-drag pointer capture isn't lost. Display-only bits carry
  // `data-live="<key>"` and are updated in place by updateLeaseParams().
  CL.components.renderLeaseParams = function (state) {
    const { formatEUR } = CL.lib;
    const car = CL.state.selectedCar(state);
    const opts = CL.state.selectedOptions(state);
    const price = CL.lib.totalPrice(car, opts, CL.data.taxConfig);
    const { downpayment, residual } = CL.lib.leaseBreakdown(price, state);

    return `
      <div class="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
        <div class="flex items-center mb-6">
          <div class="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3">3</div>
          <h2 class="text-xl font-semibold text-gray-800">Leasing Parameters</h2>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          <div>
            <div class="flex justify-between mb-2">
              <label class="block text-sm font-medium text-gray-700">Downpayment</label>
              <span class="font-bold text-blue-600"><span data-live="downpaymentPercent">${state.downpaymentPercent}</span>%</span>
            </div>
            <input type="range" data-action="setParam" data-key="downpaymentPercent"
              value="${state.downpaymentPercent}" min="0" max="30" step="1"
              class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
            <div class="text-xs text-gray-400 mt-1">Amount: <span data-live="downpaymentAmount">${formatEUR(downpayment)}</span></div>
          </div>

          <div>
            <div class="flex justify-between mb-2">
              <label class="block text-sm font-medium text-gray-700">Interest Rate</label>
              <span class="font-bold text-blue-600"><span data-live="interestRate">${state.interestRate.toFixed(2)}</span>%</span>
            </div>
            <input type="range" data-action="setParam" data-key="interestRate"
              value="${state.interestRate}" min="1" max="10" step="0.05"
              class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
            <div class="text-xs text-gray-400 mt-1 flex items-center justify-between gap-2">
              <span data-live="interestRateBreakdown"></span>
              <button type="button" data-action="resetInterestRate"
                class="hidden text-blue-600 hover:underline font-medium" data-live-visible="showResetInterest">
                Reset to live
              </button>
            </div>
          </div>

          <div>
            <div class="flex justify-between mb-2">
              <label class="block text-sm font-medium text-gray-700">Residual Value</label>
              <span class="font-bold text-blue-600"><span data-live="residualPercent">${state.residualPercent}</span>%</span>
            </div>
            <input type="range" data-action="setParam" data-key="residualPercent"
              value="${state.residualPercent}" min="10" max="60" step="1"
              class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600" />
            <div class="text-xs text-gray-400 mt-1">Amount: <span data-live="residualAmount">${formatEUR(residual)}</span></div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Lease Term</label>
            <select data-action="setParam" data-key="leaseTerm"
              class="block w-full px-4 py-2.5 text-base text-gray-900 border border-gray-300 rounded-lg bg-gray-50 focus:ring-blue-500 focus:border-blue-500 transition-colors">
              <option value="36" ${state.leaseTerm === 36 ? "selected" : ""}>36 Months (3 Years)</option>
              <option value="48" ${state.leaseTerm === 48 ? "selected" : ""}>48 Months (4 Years)</option>
              <option value="60" ${state.leaseTerm === 60 ? "selected" : ""}>60 Months (5 Years)</option>
            </select>
          </div>
        </div>
      </div>
    `;
  };

  // Update just the [data-live] spans on state change so sliders keep their
  // pointer capture during a drag. Called on every state change.
  CL.components.updateLeaseParams = function (root, state) {
    const { formatEUR } = CL.lib;
    const car = CL.state.selectedCar(state);
    const opts = CL.state.selectedOptions(state);
    const price = CL.lib.totalPrice(car, opts, CL.data.taxConfig);
    const { downpayment, residual } = CL.lib.leaseBreakdown(price, state);

    const liveRate = CL.data.effectiveInterestRate(car);
    const baseRate = car.baseRate;
    const eur = CL.data.rates.euribor3m;
    const eurSource = CL.data.rates.euribor3mSource || "hardcoded";
    const eurDate = CL.data.rates.euribor3mUpdated || "?";
    // Small tolerance — floating-point roundoff shouldn't hide the reset btn.
    const overridden = Math.abs(state.interestRate - liveRate) > 0.005;
    const breakdown = baseRate != null
      ? `Auto: ${baseRate.toFixed(2)}% + EURIBOR 3M ${eur.toFixed(2)}% (${eurSource}, ${eurDate}) = ${liveRate.toFixed(2)}%${overridden ? " (overridden)" : ""}`
      : `Manual (car has no baseRate)`;

    const live = {
      downpaymentPercent: String(state.downpaymentPercent),
      downpaymentAmount: formatEUR(downpayment),
      interestRate: state.interestRate.toFixed(2),
      interestRateBreakdown: breakdown,
      residualPercent: String(state.residualPercent),
      residualAmount: formatEUR(residual),
    };
    root.querySelectorAll("[data-live]").forEach((el) => {
      const v = live[el.getAttribute("data-live")];
      if (v != null) el.textContent = v;
    });
    const resetBtn = root.querySelector('[data-live-visible="showResetInterest"]');
    if (resetBtn) resetBtn.classList.toggle("hidden", !overridden || baseRate == null);
    // Sliders don't re-render across state changes, so their DOM .value can
    // drift from state (e.g. selecting a car resets interestRate). Reconcile
    // any input the user isn't actively dragging.
    root.querySelectorAll('input[data-action="setParam"]').forEach((el) => {
      if (document.activeElement === el) return;
      const key = el.dataset.key;
      const stateVal = state[key];
      if (stateVal == null) return;
      const domVal = Number(el.value);
      if (Number.isFinite(domVal) && Math.abs(domVal - stateVal) < 1e-6) return;
      el.value = String(stateVal);
    });
  };
})(window.CarLease);
