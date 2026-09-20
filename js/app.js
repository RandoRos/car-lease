(function (CL) {
  const store = CL.state.createStore(CL.state.initial());
  CL.state.resetOptions(store);

  // Root layout — regions filled by renderers below. Lease-params is
  // rendered ONCE (see components/lease-params.js) so its sliders survive
  // re-renders and keep pointer capture during a drag.
  function mountLayout() {
    const app = document.getElementById("app");
    app.innerHTML = `
      <div class="min-h-screen p-3 sm:p-4 md:p-8 pb-28 lg:pb-8">
        <div class="max-w-7xl mx-auto">
          <div id="region-header"></div>
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            <div class="lg:col-span-2 space-y-6">
              <div id="region-model-picker"></div>
              <div id="region-options-panel"></div>
              <div id="region-lease-params"></div>
            </div>
            <div class="lg:col-span-1">
              <div id="region-summary"></div>
            </div>
          </div>
          <div id="region-tco"></div>
          <div id="region-comparison"></div>
        </div>
        <div id="region-mobile-bar"></div>
      </div>
    `;
  }

  // On every state change: re-render all regions EXCEPT lease-params (which
  // owns the sliders and is rendered once at mount); patch its display-only
  // spans instead.
  function rerender(state) {
    document.getElementById("region-model-picker").innerHTML = CL.components.renderModelPicker(state);
    document.getElementById("region-options-panel").innerHTML = CL.components.renderOptionsPanel(state);
    document.getElementById("region-summary").innerHTML = CL.components.renderFinancialSummary(state);
    document.getElementById("region-tco").innerHTML = CL.components.renderTco(state);
    document.getElementById("region-comparison").innerHTML = CL.components.renderComparison(state);
    document.getElementById("region-mobile-bar").innerHTML = CL.components.renderMobileBar(state);
    CL.components.updateLeaseParams(document.getElementById("region-lease-params"), state);
  }

  function installDelegation() {
    const root = document.getElementById("app");

    root.addEventListener("click", (e) => {
      const el = e.target.closest("[data-action]");
      if (!el) return;
      const action = el.dataset.action;
      if (action === "selectCar") {
        // Radio inputs also fire click; guard so we don't run twice via change.
        if (el.tagName === "INPUT") return;
        CL.state.selectCar(store, el.dataset.carId);
      } else if (action === "applyPreset") {
        CL.state.applyPreset(store, el.dataset.preset);
      } else if (action === "setComparePreset") {
        store.set({ comparePreset: el.dataset.preset });
      } else if (action === "reset") {
        CL.state.reset(store);
      } else if (action === "resetInterestRate") {
        const state = store.get();
        const car = CL.state.selectedCar(state);
        store.set({ interestRate: CL.data.effectiveInterestRate(car) });
      }
    });

    root.addEventListener("change", (e) => {
      const el = e.target;
      const action = el.dataset && el.dataset.action;
      if (!action) return;
      if (action === "selectCar") {
        CL.state.selectCar(store, el.dataset.carId);
      } else if (action === "toggleOption") {
        CL.state.toggleOption(store, el.dataset.optionId, el.checked);
      } else if (action === "setGroupOption") {
        CL.state.setGroupOption(store, el.dataset.group, el.value);
      } else if (action === "setParam") {
        CL.state.setParam(store, el.dataset.key, el.value);
      }
    });

    root.addEventListener("input", (e) => {
      const el = e.target;
      if (el.dataset && el.dataset.action === "setParam" && el.type === "range") {
        CL.state.setParam(store, el.dataset.key, el.value);
      }
    });

    // Global hotkeys. Guarded so range/select still get native arrow-key
    // handling and typing in any input doesn't hijack keys.
    document.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && t.matches && t.matches("input, select, textarea")) return;
      const presetMap = { 1: "required", 2: "recommended", 3: "full" };
      if (presetMap[e.key]) {
        CL.state.applyPreset(store, presetMap[e.key]);
        e.preventDefault();
      } else if (e.key === "r" || e.key === "R") {
        CL.state.reset(store);
        e.preventDefault();
      }
    });
  }

  // Global hook for <img onerror> — inline handlers can't see closures, so
  // the template calls window.CarLease.app.imageError(src).
  CL.app = {
    imageError: (src) => CL.state.setImageFailed(store, src),
  };

  document.addEventListener("DOMContentLoaded", () => {
    mountLayout();
    const state = store.get();
    // Header + lease-params render exactly once (never touched by rerender).
    document.getElementById("region-header").innerHTML = CL.components.renderHeader();
    document.getElementById("region-lease-params").innerHTML =
      CL.components.renderLeaseParams(state);
    installDelegation();
    // subscribe() fires the callback once immediately with current state,
    // which paints the other regions on mount.
    store.subscribe(rerender);

    // Kick off an async EURIBOR refresh. If it changes the rate (usually
    // does the first time — hardcoded default is stale), snap the current
    // car's interest rate to the new effective value so the UI reflects it.
    // Silent no-op on failure — the hardcoded value stays.
    if (CL.lib.refreshEuribor) {
      CL.lib.refreshEuribor(() => {
        const s = store.get();
        const car = CL.state.selectedCar(s);
        store.set({ interestRate: CL.data.effectiveInterestRate(car) });
      });
    }
  });
})(window.CarLease);
