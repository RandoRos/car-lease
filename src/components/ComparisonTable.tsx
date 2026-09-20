import type { Car, Preset } from "../domain/types.ts";
import type { Financials } from "../domain/pricing.ts";
import { cars } from "../domain/cars.ts";
import { presets } from "../domain/presets.ts";
import { financialsFor } from "../domain/pricing.ts";
import { taxConfig } from "../domain/taxConfig.ts";
import { formatEUR } from "../domain/format.ts";
import { fuelInfo } from "../domain/fuels.ts";
import type { AppState } from "../store/store.tsx";
import { useStore } from "../store/store.tsx";

type Metric = "monthly" | "totalOverTerm" | "regTax" | "annualTax";

interface Row {
  car: Car;
  fin: Financials;
  bars: Record<Metric, number>;
  isCheapest: boolean;
  isPriciest: boolean;
}

function buildRows(state: AppState): Row[] {
  const preset: Preset =
    presets.find((p) => p.id === state.comparePreset) || presets[0];
  const base = cars.map((car) => ({
    car,
    fin: financialsFor(car, preset, state, taxConfig),
  }));
  base.sort((a, b) => a.fin.monthly - b.fin.monthly);
  const metrics: Metric[] = ["monthly", "totalOverTerm", "regTax", "annualTax"];
  const max: Record<Metric, number> = {
    monthly: 1,
    totalOverTerm: 1,
    regTax: 1,
    annualTax: 1,
  };
  for (const m of metrics) max[m] = Math.max(1, ...base.map((r) => r.fin[m]));
  const minMonthly = Math.min(...base.map((r) => r.fin.monthly));
  const maxMonthly = Math.max(...base.map((r) => r.fin.monthly));
  return base.map((r) => {
    const bars = {} as Record<Metric, number>;
    for (const m of metrics) bars[m] = (r.fin[m] / max[m]) * 100;
    return {
      ...r,
      bars,
      isCheapest: r.fin.monthly === minMonthly,
      isPriciest: r.fin.monthly === maxMonthly,
    };
  });
}

export function ComparisonTable() {
  const { state, dispatch } = useStore();
  const rows = buildRows(state);
  const selectedId = state.selectedCarId;

  return (
    <div className="mt-6 space-y-6">
      <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-xl font-semibold text-gray-800">
            Model Comparison
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 hidden sm:inline">
              Priced at
            </span>
            <div className="flex gap-1">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    dispatch({ type: "setComparePreset", presetId: preset.id })
                  }
                  className={
                    "px-3 py-1.5 text-xs font-semibold rounded-full border transition-all duration-200 " +
                    (state.comparePreset === preset.id
                      ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                      : "bg-white text-gray-600 border-gray-200 hover:border-blue-400 hover:text-blue-600")
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="overflow-x-auto -mx-1">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="py-2 pr-3 font-semibold">Model</th>
                <th className="py-2 px-3 font-semibold text-right whitespace-nowrap">
                  € / mo
                </th>
                <th className="py-2 px-3 font-semibold">Total over term</th>
                <th className="py-2 px-3 font-semibold text-right whitespace-nowrap">
                  Reg. tax
                </th>
                <th className="py-2 px-3 font-semibold text-right whitespace-nowrap">
                  Annual
                </th>
                <th className="py-2 px-3 font-semibold text-right whitespace-nowrap">
                  Insurance
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const fuel = fuelInfo(row.car);
                const rowCls =
                  row.car.id === selectedId ? "bg-blue-50/60" : "hover:bg-gray-50";
                const monthlyBarCls = row.isCheapest
                  ? "bg-green-500"
                  : row.isPriciest
                    ? "bg-red-400"
                    : "bg-blue-500";
                return (
                  <tr
                    key={row.car.id}
                    className={"border-t border-gray-100 transition-colors " + rowCls}
                  >
                    <td className="py-3 pr-3 align-middle">
                      <button
                        type="button"
                        onClick={() =>
                          dispatch({ type: "selectCar", carId: row.car.id })
                        }
                        className="text-left group"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={"w-2 h-2 rounded-full shrink-0 " + fuel.badge}
                          />
                          <span className="font-semibold text-gray-900 group-hover:text-blue-600 group-hover:underline">
                            {row.car.name}
                          </span>
                          {row.isCheapest ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-100 text-green-700">
                              Cheapest
                            </span>
                          ) : row.isPriciest ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">
                              Priciest
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {row.car.co2} g/km · {row.car.mass} kg
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-3 align-middle min-w-[120px]">
                      <div className="font-bold text-gray-900 text-right">
                        {formatEUR(row.fin.monthly)}
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={"h-full rounded-full " + monthlyBarCls}
                          style={{ width: row.bars.monthly + "%" }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 align-middle min-w-[140px]">
                      <div className="font-medium text-gray-700">
                        {formatEUR(row.fin.totalOverTerm)}
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gray-400"
                          style={{ width: row.bars.totalOverTerm + "%" }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3 align-middle text-right text-gray-600 whitespace-nowrap">
                      {formatEUR(row.fin.regTax)}
                    </td>
                    <td className="py-3 px-3 align-middle text-right text-gray-600 whitespace-nowrap">
                      {formatEUR(row.fin.annualTax)}
                      <span className="text-gray-400 text-xs">/yr</span>
                    </td>
                    <td
                      className={
                        "py-3 px-3 align-middle text-right whitespace-nowrap " +
                        (row.fin.insurance === 0 ? "text-gray-300" : "text-gray-600")
                      }
                    >
                      {formatEUR(row.fin.insurance)}
                      <span className="text-gray-400 text-xs">/yr</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          All figures at current lease terms ({state.downpaymentPercent}% down ·{" "}
          {state.interestRate.toFixed(1)}% · {state.residualPercent}% residual ·{" "}
          {state.leaseTerm} mo). &ldquo;Total over term&rdquo; = downpayment +
          all monthly payments + one-off registration tax + (annual tax +
          insurance) across the term.
        </p>
      </div>
    </div>
  );
}
