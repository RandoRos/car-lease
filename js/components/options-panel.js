(function (CL) {
  function previewImage(car, activePresetId) {
    const imgs = car.images || {};
    const key = activePresetId || "recommended";
    return imgs[key] || imgs.recommended || imgs.full || imgs.required || "";
  }

  function previewLabel(activePresetId) {
    const preset = CL.data.presets.find((p) => p.id === activePresetId);
    return preset ? preset.label : "Custom build";
  }

  function previewCropWidth(car) {
    const raw = car.cropWidth;
    if (raw == null) return "130%";
    return typeof raw === "number" ? raw + "%" : raw;
  }

  function previewObjectPosition(car) {
    return car.cropAnchor || "left";
  }

  function renderOptionRow(row, selectedOptions, containedBy) {
    const { esc, formatEUR } = CL.lib;
    const option = row.option;
    const selectedIds = new Set(selectedOptions.map((o) => o.id));
    const isContained = option.name in containedBy;
    const isLocked = !!option.required || option.price === 0 || isContained;
    const isSelected = selectedIds.has(option.id) || isContained;

    const wrapCls = `${
      isSelected ? "border-blue-500 bg-blue-50/30" : "border-gray-100 hover:bg-gray-50"
    } ${isLocked ? "cursor-not-allowed" : "cursor-pointer"}`;

    let badgeRight;
    if (isContained) {
      badgeRight = `<span class="bg-green-100 text-green-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full normal-case self-start sm:self-auto whitespace-nowrap">Sisaldub: ${esc(containedBy[option.name])}</span>`;
    } else if (option.price > 0) {
      badgeRight = `<span class="text-gray-900 font-semibold whitespace-nowrap">+${formatEUR(option.price)}</span>`;
    } else {
      badgeRight = `<span class="bg-green-100 text-green-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full uppercase self-start sm:self-auto">Included</span>`;
    }

    let namePill = "";
    if (option.required) {
      namePill = `<span class="bg-amber-100 text-amber-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full uppercase">Required by dealer</span>`;
    } else if (option.recommended && option.price > 0 && !isContained) {
      namePill = `<span class="bg-blue-100 text-blue-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full uppercase">Recommended</span>`;
    }

    return `
      <label class="flex items-center p-4 border rounded-xl transition-all duration-200 ${wrapCls}">
        <input type="checkbox" data-action="toggleOption" data-option-id="${esc(option.id)}"
          ${isSelected ? "checked" : ""} ${isLocked ? "disabled" : ""}
          class="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed" />
        <div class="ml-3 sm:ml-4 flex-1 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 sm:gap-2">
          <span class="flex flex-col gap-0.5">
            <span class="text-gray-700 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
              ${esc(option.name)} ${namePill}
            </span>
            ${option.description ? `<span class="text-xs sm:text-sm text-gray-500 font-normal leading-snug">${esc(option.description)}</span>` : ""}
          </span>
          ${badgeRight}
        </div>
      </label>
    `;
  }

  function renderGroupRow(row, selectedOptions) {
    const { esc, formatEUR } = CL.lib;
    const chosen = selectedOptions.find((o) => o.group === row.group);
    const wrapCls = chosen ? "border-blue-500 bg-blue-50/30" : "border-gray-100";

    let priceBadge = "";
    if (chosen) {
      if (chosen.price > 0) {
        priceBadge = `<span class="text-gray-900 font-semibold">+${formatEUR(chosen.price)}</span>`;
      } else {
        priceBadge = `<span class="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase">Included</span>`;
      }
    }

    const optionsHtml = row.options
      .map(
        (opt) => `
      <option value="${esc(opt.name)}" ${chosen && chosen.name === opt.name ? "selected" : ""}>
        ${esc(opt.name)}${opt.price > 0 ? " (+" + formatEUR(opt.price) + ")" : " (Included)"}
      </option>
    `,
      )
      .join("");

    return `
      <div class="p-4 border rounded-xl transition-all duration-200 ${wrapCls}">
        <div class="flex items-center justify-between mb-2">
          <span class="text-gray-700 font-medium flex items-center gap-2">
            ${esc(row.label)}
            ${
              row.required
                ? `<span class="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase">Required by dealer</span>`
                : `<span class="bg-purple-100 text-purple-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase">Choose one</span>`
            }
          </span>
          ${priceBadge}
        </div>
        <select data-action="setGroupOption" data-group="${esc(row.group)}"
          class="block w-full px-4 py-2.5 text-base text-gray-900 border border-gray-300 rounded-lg bg-gray-50 focus:ring-blue-500 focus:border-blue-500 transition-colors">
          ${row.required ? "" : `<option value="" ${!chosen ? "selected" : ""}>${esc(row.defaultLabel)}</option>`}
          ${optionsHtml}
        </select>
        ${
          chosen && chosen.description
            ? `<p class="mt-2 text-xs sm:text-sm text-gray-500 leading-snug">${esc(chosen.description)}</p>`
            : ""
        }
      </div>
    `;
  }

  CL.components.renderOptionsPanel = function (state) {
    const { esc } = CL.lib;
    const car = CL.state.selectedCar(state);
    if (!car) return "";
    const selectedOptions = CL.state.selectedOptions(state);
    const containedBy = CL.lib.containedByMap(selectedOptions);
    const active = CL.lib.activePreset(car, state.selectedOptionIds, CL.data.presets);
    const previewSrc = previewImage(car, active);
    const failed = !!state.failedImages[previewSrc];

    const sections = CL.lib.optionSectionRows(
      car,
      CL.data.optionSections,
      CL.data.groupLabels,
      CL.data.groupDefaultLabels,
    );

    const sectionsHtml = sections
      .map(
        (section) => `
      <div>
        <div class="flex items-baseline gap-2 mb-3">
          <h3 class="text-sm font-bold uppercase tracking-wide text-gray-500">${esc(section.label)}</h3>
          ${section.sublabel ? `<span class="text-xs text-gray-400">${esc(section.sublabel)}</span>` : ""}
        </div>
        <div class="grid grid-cols-1 gap-3">
          ${section.rows
            .map((row) =>
              row.type === "option"
                ? renderOptionRow(row, selectedOptions, containedBy)
                : renderGroupRow(row, selectedOptions),
            )
            .join("")}
        </div>
      </div>
    `,
      )
      .join("");

    const presetKey = { required: "1", recommended: "2", full: "3" };
    const presetButtons = CL.data.presets
      .map(
        (preset) => `
      <button type="button" data-action="applyPreset" data-preset="${esc(preset.id)}"
        title="Shortcut: ${presetKey[preset.id] || ""}"
        class="px-3.5 py-1.5 text-sm font-semibold rounded-full border transition-all duration-200 ${
          active === preset.id
            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
            : "bg-white text-gray-600 border-gray-200 hover:border-blue-400 hover:text-blue-600"
        }">
        ${esc(preset.label)}
      </button>
    `,
      )
      .join("");

    const noOptions = !car.options || car.options.length === 0;

    // Center-anchored cars need the oversize img element itself centered on
    // the container (via translateX(-50%)), otherwise it stays glued to the
    // left edge and cropWidth > 100 crops the RIGHT side only — hiding half
    // the subject when it sits in the middle of the source.
    const anchor = previewObjectPosition(car);
    const centerAnchored = anchor === "center";
    const imgStyle = centerAnchored
      ? `width: ${previewCropWidth(car)}; left: 50%; transform: translateX(-50%); object-position: center;`
      : `width: ${previewCropWidth(car)}; object-position: ${anchor};`;
    const imgPosCls = centerAnchored
      ? "absolute top-0 h-full max-w-none object-cover"
      : "absolute inset-0 h-full w-full max-w-none object-cover";
    const previewHtml =
      previewSrc && !failed
        ? `<img src="${esc(previewSrc)}" alt="${esc(car.name + " — " + previewLabel(active))}"
             class="${imgPosCls}"
             style="${imgStyle}"
             onerror="window.CarLease.app.imageError('${esc(previewSrc)}')" />`
        : `
          <div class="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
            <svg class="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                d="M3 13l2-5a2 2 0 011.9-1.4h10.2A2 2 0 0119 8l2 5m-18 0v4a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-4m-18 0h18M6.5 13.5h.01M17.5 13.5h.01"></path>
            </svg>
            <span class="text-sm font-medium">${esc(car.name)}</span>
            <span class="text-xs">Image coming soon</span>
          </div>
        `;

    return `
      <div class="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div class="flex items-center">
            <div class="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3">2</div>
            <h2 class="text-xl font-semibold text-gray-800">Configure Options</h2>
          </div>
          <div class="flex flex-wrap gap-2">${presetButtons}</div>
        </div>

        <div class="relative mb-5 rounded-xl overflow-hidden border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 aspect-[16/9]">
          ${previewHtml}
          <span class="absolute top-3 left-3 bg-black/60 text-white text-xs font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
            ${esc(previewLabel(active))}
          </span>
        </div>

        <div class="space-y-6">${sectionsHtml}</div>

        ${noOptions ? `<div class="text-gray-500 italic p-4 bg-gray-50 rounded-lg text-center">No additional options available for this model.</div>` : ""}
      </div>
    `;
  };
})(window.CarLease);
