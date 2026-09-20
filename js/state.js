(function (CL) {
  // Tiny store: state.get() / state.set(patch) / state.subscribe(fn).
  // set() shallow-merges the patch and calls every subscriber with the new
  // state; subscribe() invokes the callback once immediately with current
  // state so a mount-and-hydrate call site can stay symmetric.
  function createStore(initial) {
    let s = initial;
    const subs = [];
    return {
      get: () => s,
      set: (patch) => {
        s = Object.assign({}, s, patch);
        subs.forEach((f) => f(s));
      },
      subscribe: (f) => {
        subs.push(f);
        f(s);
      },
    };
  }

  CL.state.createStore = createStore;

  // Convenience helpers layered on top of the store — bundle common state
  // transitions so components dispatch intent, not raw patches.
  CL.state.selectedCar = (state) =>
    CL.data.cars.find((c) => c.id === state.selectedCarId) || CL.data.cars[0];

  CL.state.selectedOptions = (state) => {
    const car = CL.state.selectedCar(state);
    if (!car.options) return [];
    return car.options.filter((o) => state.selectedOptionIds.has(o.id));
  };

  CL.state.applyPreset = (store, presetId) => {
    const state = store.get();
    const car = CL.state.selectedCar(state);
    const preset = CL.data.presets.find((p) => p.id === presetId);
    if (!preset) return;
    const ids = new Set(CL.lib.optionsForPreset(car, preset).map((o) => o.id));
    store.set({ selectedOptionIds: ids });
  };

  CL.state.resetOptions = (store) => CL.state.applyPreset(store, "required");

  // Reset EVERYTHING to defaults (car, options, lease params, comparePreset,
  // failedImages). Uses initial() as single source of truth for defaults.
  CL.state.reset = (store) => {
    store.set(CL.state.initial());
    CL.state.resetOptions(store);
  };

  CL.state.selectCar = (store, carId) => {
    const car = CL.data.cars.find((c) => c.id === carId) || CL.data.cars[0];
    // Reset the interest rate to the newly-selected car's dealer spread +
    // current EURIBOR. Slider still overrides freely; changing car snaps
    // back to the live number so what-ifs don't stick across models.
    store.set({
      selectedCarId: carId,
      interestRate: CL.data.effectiveInterestRate(car),
    });
    CL.state.resetOptions(store);
  };

  CL.state.toggleOption = (store, optionId, checked) => {
    const state = store.get();
    const ids = new Set(state.selectedOptionIds);
    if (checked) ids.add(optionId);
    else ids.delete(optionId);
    store.set({ selectedOptionIds: ids });
  };

  CL.state.setGroupOption = (store, group, optionName) => {
    const state = store.get();
    const car = CL.state.selectedCar(state);
    const groupOptions = (car.options || []).filter((o) => o.group === group);
    let chosen = groupOptions.find((o) => o.name === optionName);
    if (!chosen) chosen = groupOptions.find((o) => o.required);
    const ids = new Set(state.selectedOptionIds);
    for (const o of groupOptions) ids.delete(o.id);
    if (chosen) ids.add(chosen.id);
    store.set({ selectedOptionIds: ids });
  };

  CL.state.setParam = (store, key, value) => {
    const num = Number(value);
    store.set({ [key]: Number.isFinite(num) ? num : value });
  };

  CL.state.setImageFailed = (store, src) => {
    const state = store.get();
    if (state.failedImages[src]) return;
    store.set({
      failedImages: Object.assign({}, state.failedImages, { [src]: true }),
    });
  };

  CL.state.initial = () => ({
    selectedCarId: CL.data.cars[0].id,
    selectedOptionIds: new Set(),
    comparePreset: "recommended",
    failedImages: {},
    downpaymentPercent: 10,
    interestRate: CL.data.effectiveInterestRate(CL.data.cars[0]),
    residualPercent: 40,
    leaseTerm: 60,
  });
})(window.CarLease);
