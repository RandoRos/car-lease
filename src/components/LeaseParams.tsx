import { formatEUR } from "../domain/format.ts";
import { leaseBreakdown, totalPrice } from "../domain/pricing.ts";
import { taxConfig } from "../domain/taxConfig.ts";
import { effectiveInterestRate } from "../domain/rates.ts";
import {
  rates,
  selectedCar,
  selectedOptions,
  useStore,
} from "../store/store.tsx";
import type { AppState } from "../store/store.tsx";

// In React the sliders are controlled inputs whose DOM nodes persist across
// renders, so the vanilla "render once + patch [data-live] spans" hack (which
// existed only to keep pointer capture during a drag) is unnecessary here.
export function LeaseParams() {
  const { state, dispatch } = useStore();
  const car = selectedCar(state);
  const opts = selectedOptions(state);
  const price = totalPrice(car, opts, taxConfig);
  const { downpayment, residual } = leaseBreakdown(price, state);

  const setParam = (key: keyof AppState, value: number) =>
    dispatch({ type: "setParam", key, value });

  const liveRate = effectiveInterestRate(car);
  const baseRate = car.baseRate;
  const overridden = Math.abs(state.interestRate - liveRate) > 0.005;
  const eurSource = rates.euribor3mSource || "hardcoded";
  const eurDate = rates.euribor3mUpdated || "?";
  const breakdown =
    baseRate != null
      ? `Auto: ${baseRate.toFixed(2)}% + EURIBOR 3M ${rates.euribor3m.toFixed(2)}% (${eurSource}, ${eurDate}) = ${liveRate.toFixed(2)}%${overridden ? " (overridden)" : ""}`
      : "Manual (car has no baseRate)";
  const showReset = overridden && baseRate != null;

  return (
    <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
      <div className="flex items-center mb-6">
        <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3">
          3
        </div>
        <h2 className="text-xl font-semibold text-gray-800">
          Leasing Parameters
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        <div>
          <div className="flex justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Downpayment
            </label>
            <span className="font-bold text-blue-600">
              {state.downpaymentPercent}%
            </span>
          </div>
          <input
            type="range"
            value={state.downpaymentPercent}
            min={0}
            max={30}
            step={1}
            onChange={(e) => setParam("downpaymentPercent", Number(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <div className="text-xs text-gray-400 mt-1">
            Amount: {formatEUR(downpayment)}
          </div>
        </div>

        <div>
          <div className="flex justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Interest Rate
            </label>
            <span className="font-bold text-blue-600">
              {state.interestRate.toFixed(2)}%
            </span>
          </div>
          <input
            type="range"
            value={state.interestRate}
            min={1}
            max={10}
            step={0.05}
            onChange={(e) => setParam("interestRate", Number(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <div className="text-xs text-gray-400 mt-1 flex items-center justify-between gap-2">
            <span>{breakdown}</span>
            {showReset && (
              <button
                type="button"
                onClick={() => dispatch({ type: "resetInterestRate" })}
                className="text-blue-600 hover:underline font-medium"
              >
                Reset to live
              </button>
            )}
          </div>
        </div>

        <div>
          <div className="flex justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Residual Value
            </label>
            <span className="font-bold text-blue-600">
              {state.residualPercent}%
            </span>
          </div>
          <input
            type="range"
            value={state.residualPercent}
            min={10}
            max={60}
            step={1}
            onChange={(e) => setParam("residualPercent", Number(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <div className="text-xs text-gray-400 mt-1">
            Amount: {formatEUR(residual)}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Lease Term
          </label>
          <select
            value={state.leaseTerm}
            onChange={(e) => setParam("leaseTerm", Number(e.target.value))}
            className="block w-full px-4 py-2.5 text-base text-gray-900 border border-gray-300 rounded-lg bg-gray-50 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          >
            <option value={36}>36 Months (3 Years)</option>
            <option value={48}>48 Months (4 Years)</option>
            <option value={60}>60 Months (5 Years)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
