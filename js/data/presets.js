(function (CL) {
  const isLocked = (option) => !!option.required || option.price === 0;

  CL.data.presets = [
    {
      id: "required",
      label: "Required minimum",
      includes: (option) => isLocked(option),
    },
    {
      id: "recommended",
      label: "Recommended",
      includes: (option) => isLocked(option) || !!option.recommended,
    },
    {
      id: "full",
      label: "Fully kitted",
      includes: () => true,
      groupPick: "last",
    },
  ];
})(window.CarLease);
