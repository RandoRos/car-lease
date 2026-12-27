// What the options panel shows for one option in the current selection
// (#36): its effective price, whether that price is an estimate, the
// package-price hint and why it can't be picked. Pure, so the components
// stay thin and the wording is tested here.
import type { Car, CarOption } from "./types.ts";
import { formatEUR } from "./format.ts";
import {
  availability,
  effectivePrice,
  reasonText,
  type EffectivePrice,
  type SelectionView,
} from "./rules.ts";

export interface OptionState {
  /** In the fitted set: selected, or bundled by a selected tier. */
  fitted: boolean;
  /** Name of the selected tier that bundles it. */
  bundledBy?: string;
  price: EffectivePrice;
  /** The effective price is converted from BMW.de: show "Est.". */
  estimated: boolean;
  /** "Koos: M sportpakett · muidu 320,00 €" when a package sets the price. */
  priceHint?: string;
  /** "Nõuab: …" / "Ei sobi: …" when it can't be picked now. */
  disabledReason?: string;
}

function nameOf(car: Car, id: string): string {
  return (car.options ?? []).find((o) => o.id === id)?.name ?? id;
}

export function optionState(option: CarOption, view: SelectionView): OptionState {
  const price = effectivePrice(option, view);
  const state: OptionState = {
    fitted: view.fitted.has(option.id),
    price,
    estimated: price.priceSource === "de-converted" && price.price > 0,
  };
  if (price.via?.kind === "bundled") state.bundledBy = nameOf(view.car, price.via.id);
  else if (price.via && price.price !== price.base)
    state.priceHint =
      "Koos: " + nameOf(view.car, price.via.id) + " · muidu " + formatEUR(price.base);
  if (!state.fitted) {
    const a = availability(option, view);
    if (!a.ok) state.disabledReason = reasonText(view.car, a.reasons[0]);
  }
  return state;
}

/** A native <option> holds text only: "Name (+1 050,00 € est.)", "Name
 * (Standard)" or "Name — nõuab: …". */
export function groupOptionLabel(option: CarOption, state: OptionState): string {
  let label = option.name;
  if (state.price.price > 0)
    label += " (+" + formatEUR(state.price.price) + (state.estimated ? " est." : "") + ")";
  else label += " (" + (state.bundledBy ? "Sisaldub" : option.standard ? "Standard" : "Included") + ")";
  if (state.disabledReason)
    label += " — " + state.disabledReason.charAt(0).toLowerCase() + state.disabledReason.slice(1);
  return label;
}

/** Any option of this car priced from BMW.de, for the "Est." legend. */
export function hasEstimatedPrices(car: Car): boolean {
  return (car.options ?? []).some(
    (o) =>
      o.priceSource === "de-converted" ||
      (o.priceWith ?? []).some((p) => p.priceSource === "de-converted"),
  );
}

/** A selected option is charged at a converted price. */
export function selectionHasEstimate(
  selectedOptions: readonly CarOption[],
  view: SelectionView,
): boolean {
  return selectedOptions.some((o) => optionState(o, view).estimated);
}
