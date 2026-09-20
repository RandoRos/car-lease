import { formatDelta, formatEUR } from "../domain/format.ts";
import {
  discountedBase as discountedBaseOf,
  leaseBreakdown,
} from "../domain/pricing.ts";
import { totalOptionsPrice } from "../domain/options.ts";
import { computeTaxFor } from "../domain/tax.ts";
import { taxConfig } from "../domain/taxConfig.ts";
import { baseline, currentCar } from "../domain/currentCar.ts";
import { selectedCar, selectedOptions, useStore } from "../store/store.tsx";

const deltaClsLight = (d: number) =>
  d > 0 ? "text-red-400" : d < 0 ? "text-green-400" : "text-gray-500";
const deltaClsMuted = (d: number) =>
  d > 0 ? "text-red-300" : d < 0 ? "text-green-300" : "text-gray-500";

export function FinancialSummary() {
  const { state } = useStore();
  const car = selectedCar(state);
  const opts = selectedOptions(state);
  const discountedBase = discountedBaseOf(car);
  const optionsPrice = totalOptionsPrice(opts);
  const regTax = computeTaxFor(car, taxConfig.registration);
  const annualTax = computeTaxFor(car, taxConfig.annual);
  const mtpl = car.mtpl || 0;
  const kasko = car.kasko || 0;
  const insurance = mtpl + kasko;
  const currentMtpl = currentCar.mtpl || 0;
  const currentKasko = currentCar.kasko || 0;
  const currentInsurance = currentMtpl + currentKasko;
  const mtplDelta = mtpl - currentMtpl;
  const kaskoDelta = kasko - currentKasko;
  const insuranceDelta = insurance - currentInsurance;

  const totalPrice = discountedBase + optionsPrice + regTax;
  const { downpayment, residual, financed, monthly } = leaseBreakdown(
    totalPrice,
    state,
  );
  const annualTaxDelta = annualTax - baseline.annualTax;
  const monthlyDelta = monthly - baseline.monthlyPayment;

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

  const estBadge = (
    <span className="bg-amber-400/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide">
      Est.
    </span>
  );

  return (
    <div className="bg-gray-900 text-white p-5 sm:p-6 rounded-2xl shadow-xl lg:sticky lg:top-6">
      <h2 className="text-xl font-bold mb-6 border-b border-gray-700 pb-4">
        Financial Summary
      </h2>
      <div className="space-y-4 text-sm">
        <div className="flex justify-between items-center">
          <span className="text-gray-400">Base Price</span>
          <span className="font-medium">{formatEUR(car.basePrice)}</span>
        </div>
        <div className="flex justify-between items-center text-green-400">
          <span>Dealer Discount</span>
          <span>-{formatEUR(car.discount)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-400">Discounted Base</span>
          <span className="font-medium">{formatEUR(discountedBase)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-400">Total Options</span>
          <span className="font-medium text-blue-400">
            +{formatEUR(optionsPrice)}
          </span>
        </div>
        <div className="flex justify-between items-center border-b border-gray-700 pb-4">
          <span className="text-gray-400 flex items-center gap-2">
            Registreerimistasu
            {estBadge}
          </span>
          <span className="font-medium text-blue-400">+{formatEUR(regTax)}</span>
        </div>

        <div className="flex justify-between items-end pt-2">
          <span className="text-gray-300 font-semibold text-base">
            Total Vehicle Price
          </span>
          <span className="text-2xl font-bold text-white">
            {formatEUR(totalPrice)}
          </span>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-700 space-y-4">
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

        <div className="mt-6 pt-6 border-t border-gray-700 space-y-4">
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
          <div className="flex justify-between items-center text-xs text-gray-500">
            <span>
              Based on {car.co2} g/km CO₂ · {car.mass} kg
            </span>
            <span>vs {formatEUR(baseline.annualTax)} now</span>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-700 space-y-4">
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
                className={"text-xs font-semibold " + deltaClsLight(insuranceDelta)}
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
                {formatEUR(kasko)}
                <span className="text-gray-500">/yr</span>
              </span>
              <span className={"font-semibold " + deltaClsMuted(kaskoDelta)}>
                {formatDelta(kaskoDelta)}
              </span>
            </div>
          </div>
          <div className="flex justify-between items-center text-xs text-gray-500">
            <span>
              vs {formatEUR(currentInsurance)}/yr now ({formatEUR(currentMtpl)}{" "}
              MTPL · {formatEUR(currentKasko)} kasko)
            </span>
          </div>
        </div>

        <div className="mt-8 bg-gradient-to-br from-blue-600 to-blue-800 p-5 rounded-xl shadow-inner border border-blue-500/30">
          <div className="text-blue-100 text-sm font-medium mb-1 uppercase tracking-wider">
            Est. Monthly Payment
          </div>
          <div className="flex items-baseline gap-3 flex-wrap">
            <div className="text-4xl font-extrabold tracking-tight">
              {formatEUR(monthly)}
            </div>
            <span
              className={"text-sm font-bold px-2 py-0.5 rounded-full " + monthlyDeltaCls}
            >
              {formatDelta(monthlyDelta)}/mo
            </span>
          </div>
          <div className="text-blue-200 text-xs mt-1">
            vs {formatEUR(baseline.monthlyPayment)} current
          </div>
          <div className="text-blue-200 text-xs mt-3 flex items-center">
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
