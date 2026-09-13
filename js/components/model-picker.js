(function (CL) {
  function carsByBrand(cars) {
    const groups = [];
    const byBrand = {};
    for (const car of cars) {
      const brand = car.brand || "Other";
      if (!byBrand[brand]) {
        byBrand[brand] = { brand, cars: [] };
        groups.push(byBrand[brand]);
      }
      byBrand[brand].cars.push(car);
    }
    return groups;
  }

  function renderCard(car, isSelected) {
    const { esc, formatEUR, fuelInfo } = CL.lib;
    const fuel = fuelInfo(car);
    const cardCls = isSelected
      ? "border-blue-600 bg-blue-50/50 shadow-md"
      : "border-gray-100 hover:border-blue-300 hover:bg-gray-50";
    return `
      <label class="relative flex flex-col p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${cardCls}">
        <input type="radio" name="carModel" data-action="selectCar" data-car-id="${esc(car.id)}"
          ${isSelected ? "checked" : ""} class="hidden" />
        <div class="flex items-start justify-between gap-2">
          <span class="font-bold text-lg text-gray-900">${esc(car.name)}</span>
          <span class="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${fuel.badge}">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${fuel.icon}</svg>
            ${esc(fuel.label)}
          </span>
        </div>
        <div class="mt-2 space-y-1">
          <div class="flex justify-between text-sm">
            <span class="text-gray-500">Base Price:</span>
            <span class="font-medium">${formatEUR(car.basePrice)}</span>
          </div>
          <div class="flex justify-between text-sm">
            <span class="text-green-600">Discount:</span>
            <span class="font-medium text-green-600">-${formatEUR(car.discount)}</span>
          </div>
          <div class="flex justify-between text-sm">
            <span class="text-gray-500">Power:</span>
            <span class="font-medium">${car.powerKw ? car.powerKw + " kW" : "—"}</span>
          </div>
        </div>
      </label>
    `;
  }

  CL.components.renderModelPicker = function (state) {
    const { esc } = CL.lib;
    const selected = CL.state.selectedCar(state);
    const groups = carsByBrand(CL.data.cars);
    return `
      <div class="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
        <div class="flex items-center mb-4">
          <div class="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3">1</div>
          <h2 class="text-xl font-semibold text-gray-800">Select Model</h2>
        </div>
        <div class="space-y-6">
          ${groups
            .map(
              (group) => `
            <div>
              <div class="flex items-center gap-3 mb-3">
                <h3 class="text-xs font-bold uppercase tracking-wider text-gray-400">${esc(group.brand)}</h3>
                <div class="flex-1 h-px bg-gray-100"></div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${group.cars.map((c) => renderCard(c, c.id === selected.id)).join("")}
              </div>
            </div>
          `,
            )
            .join("")}
        </div>
      </div>
    `;
  };
})(window.CarLease);
