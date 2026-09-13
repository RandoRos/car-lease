(function (CL) {
  CL.data.groupLabels = {
    rims: "Veljed",
    paint: "Värv",
    mbPackage: "Varustuspakett",
    teslaVersion: "Versioon",
  };

  CL.data.groupDefaultLabels = {
    paint: "Default (white)",
    mbPackage: "Advanced (standard)",
    teslaVersion: "Long Range RWD (standard)",
  };

  // Option sections, in display order. A row lands in the first section
  // whose match returns true; `extras` has no match so catches leftovers.
  CL.data.optionSections = [
    {
      id: "appearance",
      label: "Värv & veljed",
      sublabel: "Colour and wheels",
      groups: ["paint", "rims"],
    },
    {
      id: "packages",
      label: "Paketid",
      sublabel: "Equipment bundles",
      groups: ["mbPackage", "teslaVersion"],
      match: (option) => /pakett|package/i.test(option.name),
    },
    {
      id: "extras",
      label: "Lisavarustus",
      sublabel: "Additional options",
    },
  ];
})(window.CarLease);
