(function (CL) {
  // Estonian locale: "56 290,00 €" — space thousands, comma decimal, symbol
  // after with non-breaking space. Consistent with the rest of the UI's
  // Estonian labels (Mootorsõidukimaks, Aastamaks, Sisaldub, …).
  const eurFmt = new Intl.NumberFormat("et-EE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function formatEUR(value) {
    return eurFmt.format(Number(value));
  }

  function formatDelta(value) {
    const sign = value > 0 ? "+" : value < 0 ? "-" : "";
    return sign + eurFmt.format(Math.abs(Number(value)));
  }

  function fuelInfo(car) {
    return (
      CL.data.fuelTypes[car.fuel] || {
        label: car.fuel || "—",
        badge: "bg-gray-100 text-gray-700 border-gray-200",
        icon: CL.data.FUEL_ICONS.pump,
      }
    );
  }

  function esc(s) {
    if (s == null) return "";
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  CL.lib.formatEUR = formatEUR;
  // Alias so any missed call site still renders sensibly.
  CL.lib.formatPrice = formatEUR;
  CL.lib.formatDelta = formatDelta;
  CL.lib.fuelInfo = fuelInfo;
  CL.lib.esc = esc;
})(window.CarLease);
