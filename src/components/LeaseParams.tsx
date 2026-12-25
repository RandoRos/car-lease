import { useId } from "react";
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
import { Field } from "./ui/Field.tsx";
import { Panel } from "./ui/Panel.tsx";
import { Select } from "./ui/Select.tsx";

const RANGE =
  "w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600";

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
  const termId = useId();

  // One row of four on xl. The interest hint wraps inside its own column so
  // the Tab order (slider, Reset to live, Residual) stays as it was.
  return (
    <Panel step={3} title="Leasing Parameters">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Field
          density="compact"
          label="Downpayment"
          value={`${state.downpaymentPercent}%`}
          hint={`Amount: ${formatEUR(downpayment)}`}
        >
          <input
            type="range"
            aria-label="Downpayment"
            value={state.downpaymentPercent}
            min={0}
            max={30}
            step={1}
            onChange={(e) => setParam("downpaymentPercent", Number(e.target.value))}
            className={RANGE}
          />
        </Field>
        <Field
          density="compact"
          label="Interest Rate"
          value={`${state.interestRate.toFixed(2)}%`}
          hint={
            <span className="flex flex-wrap items-start justify-between gap-x-2 gap-y-0.5">
              <span className="min-w-0">{breakdown}</span>
              {showReset && (
                <button
                  type="button"
                  onClick={() => dispatch({ type: "resetInterestRate" })}
                  className="text-blue-600 hover:underline font-medium"
                >
                  Reset to live
                </button>
              )}
            </span>
          }
        >
          <input
            type="range"
            aria-label="Interest Rate"
            value={state.interestRate}
            min={1}
            max={10}
            step={0.05}
            onChange={(e) => setParam("interestRate", Number(e.target.value))}
            className={RANGE}
          />
        </Field>
        <Field
          density="compact"
          label="Residual Value"
          value={`${state.residualPercent}%`}
          hint={`Amount: ${formatEUR(residual)}`}
        >
          <input
            type="range"
            aria-label="Residual Value"
            value={state.residualPercent}
            min={10}
            max={60}
            step={1}
            onChange={(e) => setParam("residualPercent", Number(e.target.value))}
            className={RANGE}
          />
        </Field>
        <Field density="compact" label="Lease Term" htmlFor={termId}>
          <Select
            id={termId}
            size="sm"
            value={state.leaseTerm}
            onChange={(e) => setParam("leaseTerm", Number(e.target.value))}
          >
            <option value={36}>36 Months (3 Years)</option>
            <option value={48}>48 Months (4 Years)</option>
            <option value={60}>60 Months (5 Years)</option>
          </Select>
        </Field>
      </div>
    </Panel>
  );
}
