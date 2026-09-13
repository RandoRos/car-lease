(function (CL) {
  // Options that are locked on: dealer-required or included with the model
  // (price 0). Always selected & disabled. Note: this is the "structural"
  // lock — bundled-by-a-tier locking is decided by isLocked below.
  function isStructurallyLocked(option) {
    return !!option.required || option.price === 0;
  }

  // Options that a preset selects for a given car, keeping at most one per
  // mutually-exclusive group. groupPick="last" picks the last item.
  function optionsForPreset(car, preset) {
    const candidates = (car.options || []).filter(preset.includes);
    const pickLast = preset.groupPick === "last";
    const keepForGroup = {};
    for (const option of candidates) {
      if (!option.group) continue;
      if (pickLast || !(option.group in keepForGroup)) {
        keepForGroup[option.group] = option;
      }
    }
    return candidates.filter(
      (option) => !option.group || keepForGroup[option.group] === option,
    );
  }

  // Options price for a car at a given preset, mirroring live selection
  // logic (one pick per group; contains bundles don't double-charge).
  function optionsPriceFor(car, preset) {
    const chosen = optionsForPreset(car, preset);
    const contained = new Set();
    for (const o of chosen) for (const n of o.contains || []) contained.add(n);
    return chosen.reduce(
      (sum, o) => (contained.has(o.name) ? sum : sum + o.price),
      0,
    );
  }

  // Map of option name -> the selected tier that bundles it.
  function containedByMap(selectedOptions) {
    const map = {};
    for (const option of selectedOptions) {
      for (const name of option.contains || []) {
        if (!(name in map)) map[name] = option.name;
      }
    }
    return map;
  }

  // Which preset (if any) matches the current selection exactly (by option
  // ids). When manually toggling diverges, highlight clears automatically.
  function activePreset(car, selectedIds, presets) {
    const match = presets.find((preset) => {
      const expectedIds = optionsForPreset(car, preset).map((o) => o.id);
      if (expectedIds.length !== selectedIds.size) return false;
      return expectedIds.every((id) => selectedIds.has(id));
    });
    return match ? match.id : null;
  }

  // Bucket rows into optionSection rows (Appearance / Packages / Extras).
  // Rows: {type:'option', option} or {type:'group', group, options}.
  function buildOptionRows(car, groupLabels, groupDefaultLabels) {
    const rows = [];
    const seenGroups = new Set();
    for (const option of car.options || []) {
      if (!option.group) {
        rows.push({ type: "option", key: option.id, option });
        continue;
      }
      if (seenGroups.has(option.group)) continue;
      seenGroups.add(option.group);
      const groupOptions = (car.options || []).filter(
        (o) => o.group === option.group,
      );
      rows.push({
        type: "group",
        key: "group:" + option.group,
        group: option.group,
        label: groupLabels[option.group] || option.group,
        defaultLabel: groupDefaultLabels[option.group] || "Default",
        required: groupOptions.some((o) => o.required),
        options: groupOptions,
      });
    }
    return rows;
  }

  function sectionIdForRow(row, sections) {
    const explicit =
      row.type === "group"
        ? (row.options.find((o) => o.section) || {}).section
        : row.option.section;
    if (explicit) return explicit;
    if (row.type === "group") {
      const byGroup = sections.find((s) => (s.groups || []).includes(row.group));
      if (byGroup) return byGroup.id;
    } else {
      const byMatch = sections.find(
        (s) => s.match && s.match(row.option),
      );
      if (byMatch) return byMatch.id;
    }
    const fallback = sections.find(
      (s) => !s.match && !(s.groups && s.groups.length),
    );
    return fallback ? fallback.id : null;
  }

  function optionSectionRows(car, sections, groupLabels, groupDefaultLabels) {
    const rows = buildOptionRows(car, groupLabels, groupDefaultLabels);
    return sections
      .map((section) =>
        Object.assign({}, section, {
          rows: rows.filter((row) => sectionIdForRow(row, sections) === section.id),
        }),
      )
      .filter((section) => section.rows.length > 0);
  }

  CL.lib.isStructurallyLocked = isStructurallyLocked;
  CL.lib.optionsForPreset = optionsForPreset;
  CL.lib.optionsPriceFor = optionsPriceFor;
  CL.lib.containedByMap = containedByMap;
  CL.lib.activePreset = activePreset;
  CL.lib.optionSectionRows = optionSectionRows;
})(window.CarLease);
