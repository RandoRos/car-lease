// Estonian locale: "56 290,00 €" — space thousands, comma decimal, symbol
// after with non-breaking space. Consistent with the UI's Estonian labels.
const eurFmt = new Intl.NumberFormat("et-EE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatEUR(value: number): string {
  return eurFmt.format(Number(value));
}

export function formatDelta(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return sign + eurFmt.format(Math.abs(Number(value)));
}

// Interest rates in the same locale: "3,90 %" (percent points in, 2 decimals).
const pctFmt = new Intl.NumberFormat("et-EE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPercent(value: number): string {
  return pctFmt.format(Number(value)) + "\u00a0%";
}
