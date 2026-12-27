// BMW.de → Estonian option price (#36): swap German VAT (19 %) for Estonian
// VAT (24 %) and round UP to the next 10 €. Checked against configure.bmw.ee
// on 2026-12-26/27 (priceConvert.test.ts holds the evidence): 12 of 16
// options match exactly, two are 1 € off, two differ (Parking Assistant
// Professional, M paint), and base prices don't follow it at all. So it is
// used only for an option without any Estonian price, never for paint or a
// base price, and the UI marks the result "Est." (priceSource "de-converted").

/** EE price in whole € for a BMW.de price incl. 19 % VAT (may carry cents). */
export function deToEe(deInclVat: number): number {
  if (!Number.isFinite(deInclVat) || deInclVat < 0)
    throw new RangeError(`DE price ${deInclVat} must be a number ≥ 0`);
  // Integer cents, so 1190 € → exactly 1240 €, not 1240.0000001 → 1250 €.
  const cents = Math.round(deInclVat * 100);
  // € × 124 / 119, rounded up to 10 € (1000 cents): ceil(cents × 124 / 119000).
  return Math.ceil((cents * 124) / (119 * 1000)) * 10;
}
