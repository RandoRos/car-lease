import { formatDelta, formatEUR } from "../domain/format.ts";
import {
  discountedBase as discountedBaseOf,
  leaseBreakdown,
  totalPrice as totalPriceOf,
} from "../domain/pricing.ts";
import { totalOptionsPrice } from "../domain/options.ts";
import { viewOf } from "../domain/rules.ts";
import { selectionHasEstimate } from "../domain/optionState.ts";
import { insuranceFor, insuranceForCurrent } from "../domain/insurance.ts";
import { computeTaxFor } from "../domain/tax.ts";
import { taxConfig } from "../domain/taxConfig.ts";
import { selectedCar, selectedOptions, useStore } from "../store/store.tsx";
import { Badge } from "./ui/Badge.tsx";
import { AnimatedNumber } from "./ui/AnimatedNumber.tsx";

const deltaClsLight = (d: number) =>
  d > 0 ? "text-red-400" : d < 0 ? "text-green-400" : "text-gray-500";
const deltaClsMuted = (d: number) =>
  d > 0 ? "text-red-300" : d < 0 ? "text-green-300" : "text-gray-500";

export function FinancialSummary() {
  const { state } = useStore();
  const car = selectedCar(state);
  const opts = selectedOptions(state);
  const discountedBase = discountedBaseOf(car);
  const optionsPrice = totalOptionsPrice(car, opts);
  // Some option is priced from the BMW.de list (#36), not an Estonian price.
  const optionsEstimated = selectionHasEstimate(
    opts,
    viewOf(car, state.selectedOptionIds),
  );
  const regTax = computeTaxFor(car, taxConfig.registration);
  const annualTax = computeTaxFor(car, taxConfig.annual);
  const ins = insuranceFor(car);
  const currentIns = insuranceForCurrent(state.currentCar);
  const mtpl = ins.mtplAnnual; // annual €
  const kaskoMo = ins.kaskoMonthly; // monthly €
  const insurance = ins.annual; // combined annual €
  const currentMtpl = currentIns.mtplAnnual;
  const currentKaskoMo = currentIns.kaskoMonthly;
  const currentInsurance = currentIns.annual;
  const mtplDelta = mtpl - currentMtpl;
  const kaskoDelta = kaskoMo - currentKaskoMo; // monthly delta
  const insuranceDelta = insurance - currentInsurance;

  // optionsPrice / regTax above are display lines only; the financed total
  // comes from pricing.ts so it can't drift from LeaseParams and Tco.
  const totalPrice = totalPriceOf(car, opts, taxConfig);
  const { downpayment, residual, financed, monthly } = leaseBreakdown(
    totalPrice,
    state,
  );
  const annualTaxDelta = annualTax - state.currentCar.annualTax;
  const monthlyDelta = monthly - state.currentCar.monthlyPayment;

  const annualDeltaCls =
    annualTaxDelta > 0
      ? "text-red-400"
      : annualTaxDelta < 0
        ? "text-green-400"
        : "text-gray-500";
  const monthlyDeltaCls =
    monthlyDelta > 0
      ? "bg-red-500/20 text-red-200"
      : monthlyDelta < 0
        ? "bg-green-500/20 text-green-200"
        : "bg-white/10 text-blue-100";

  // Count up on car/option changes only. setParam (sliders) keeps the same
  // Set, so drags snap; every option-changing action makes a new one.
  const animateKey = [state.selectedCarId, state.selectedOptionIds];

  const estBadge = (
    <Badge tone="amberSoft" size="xs" uppercase className="tracking-wide">
      Est.
    </Badge>
  );

  // Always fully visible on desktop (#24): sticky, and if the viewport is too
  // short for the whole card it scrolls inside itself instead of clipping.
  return (
    <div className="bg-gray-900 text-white p-4 sm:p-5 rounded-2xl shadow-xl lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
      <h2 className="text-lg font-bold mb-2 border-b border-gray-700 pb-2">
        Financial Summary
      </h2>
      <div className="space-y-2.5 text-sm">
        <div className="flex justify-between items-center">
          <span className="text-gray-400">Base Price</span>
          <span className="font-medium">{formatEUR(car.basePrice)}</span>
        </div>
        <div className="flex justify-between items-center text-green-400">
          <span>Dealer Discount</span>
          <span>-{formatEUR(car.discount)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-400">Final Price</span>
          <span className="font-medium">{formatEUR(discountedBase)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-400 flex items-center gap-2">
            Total Options
            {optionsEstimated && estBadge}
          </span>
          <span className="font-medium text-blue-400">
            +{formatEUR(optionsPrice)}
          </span>
        </div>
        <div className="flex justify-between items-center border-b border-gray-700 pb-2.5">
          <span className="text-gray-400 flex items-center gap-2">
            Registreerimistasu
            {estBadge}
          </span>
          <span className="font-medium text-blue-400">
            +{formatEUR(regTax)}
          </span>
        </div>

        <div className="flex justify-between items-end">
          <span className="text-gray-300 font-semibold text-base">
            Total Vehicle Price
          </span>
          <AnimatedNumber
            value={totalPrice}
            format={formatEUR}
            animateKey={animateKey}
            className="text-2xl font-bold text-white"
          />
        </div>

        <div className="mt-3 pt-3 border-t border-gray-700 space-y-2.5">
          <div className="flex justify-between items-center">
            <span className="text-gray-400">
              Downpayment ({state.downpaymentPercent}%)
            </span>
            <span className="font-medium">{formatEUR(downpayment)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Financed Amount</span>
            <span className="font-medium">{formatEUR(financed)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">
              Residual Value ({state.residualPercent}%)
            </span>
            <span className="font-medium">{formatEUR(residual)}</span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-gray-700 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-gray-300 font-semibold text-base flex items-center gap-2">
              Aastamaks
              {estBadge}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-medium">{formatEUR(annualTax)}</span>
              <span className={"text-xs font-semibold " + annualDeltaCls}>
                {formatDelta(annualTaxDelta)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-gray-700 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-gray-300 font-semibold text-base flex items-center gap-2">
              Kindlustus
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-medium">
                {formatEUR(insurance)}
                <span className="text-gray-500 text-xs">/yr</span>
              </span>
              <span
                className={
                  "text-xs font-semibold " + deltaClsLight(insuranceDelta)
                }
              >
                {formatDelta(insuranceDelta)}
              </span>
            </div>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-gray-400">Liikluskindlustus (MTPL)</span>
            <div className="flex items-baseline gap-2">
              <span className="text-gray-300">
                {formatEUR(mtpl)}
                <span className="text-gray-500">/yr</span>
              </span>
              <span className={"font-semibold " + deltaClsMuted(mtplDelta)}>
                {formatDelta(mtplDelta)}
              </span>
            </div>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-gray-400">Kasko</span>
            <div className="flex items-baseline gap-2">
              <span className="text-gray-300">
                {formatEUR(kaskoMo)}
                <span className="text-gray-500">/mo</span>
              </span>
              <span className={"font-semibold " + deltaClsMuted(kaskoDelta)}>
                {formatDelta(kaskoDelta)}
                <span className="text-gray-500">/mo</span>
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 bg-linear-to-br from-blue-600 to-blue-800 p-4 rounded-xl shadow-inner border border-blue-500/30">
          <div className="text-blue-100 text-sm font-medium mb-1 uppercase tracking-wider">
            Est. Monthly Payment
          </div>
          <div className="flex items-baseline gap-3 flex-wrap [view-transition-name:monthly-summary]">
            <AnimatedNumber
              value={monthly}
              format={formatEUR}
              animateKey={animateKey}
              className="text-4xl font-extrabold tracking-tight"
            />
            <span
              className={
                "text-sm font-bold px-2 py-0.5 rounded-full " + monthlyDeltaCls
              }
            >
              {formatDelta(monthlyDelta)}/mo
            </span>
          </div>
          <div className="text-blue-200 text-xs mt-1">
            vs {formatEUR(state.currentCar.monthlyPayment)} current
          </div>
          <div className="text-blue-200 text-xs mt-1.5 flex items-center">
            <svg
              className="w-4 h-4 mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Based on {state.interestRate.toFixed(1)}% interest over{" "}
            {state.leaseTerm} months
          </div>
        </div>
      </div>
    </div>
  );
}
