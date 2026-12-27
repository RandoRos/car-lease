import { useState } from "react";
import type { Car } from "../domain/types.ts";
import type { AllIn } from "../domain/pricing.ts";
import { presets } from "../domain/presets.ts";
import { formatEUR, formatPercent } from "../domain/format.ts";
import { fuelInfo } from "../domain/fuels.ts";
import { insuranceCaveat } from "../domain/tco.ts";
import {
  DEFAULT_SORT,
  sortRows,
  type ComparisonRow,
  type SortKey,
} from "../domain/comparison.ts";
import { comparisonView, rates, useStore } from "../store/store.tsx";
import { Button } from "./ui/Button.tsx";
import { Badge } from "./ui/Badge.tsx";
import { Panel } from "./ui/Panel.tsx";
import { SortHeader } from "./ui/SortHeader.tsx";

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "lease", label: "Liising / kuu" },
  { key: "allIn", label: "Kokku kuus" },
  { key: "totalOverTerm", label: "Total over term" },
  { key: "regTax", label: "Reg. tax" },
  { key: "annualTax", label: "Aastamaks" },
  { key: "insurance", label: "Kindlustus" },
];

type Bars = { lease: number; allIn: number; totalOverTerm: number };

function Bar({ width, cls }: { width: number; cls: string }) {
  return (
    <div className="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
      <div className={"h-full rounded-full " + cls} style={{ width: width + "%" }} />
    </div>
  );
}

// "ilma kindlustuseta" etc. under a figure that leaves an unquoted part out.
function Missing({ fin }: { fin: AllIn }) {
  const caveat = insuranceCaveat({
    mtpl: !fin.insurance.mtplKnown,
    kasko: !fin.insurance.kaskoKnown,
  });
  return caveat ? <div className="text-[10px] text-amber-700 whitespace-nowrap">{caveat}</div> : null;
}

function rateLabel(car: Car, fin: AllIn, overridden: boolean): string {
  // A car without baseRate sits at the 4 % fallback, which never follows
  // EURIBOR; say so instead of passing it off as a quote.
  return formatPercent(fin.interestRate) + (!overridden && car.baseRate == null ? " (vaikimisi)" : "");
}

function Cells({ fin, bars, barCls }: { fin: AllIn; bars?: Bars; barCls?: string }) {
  const ins = fin.insurance;
  return (
    <>
      <td className="py-2 px-3 align-middle min-w-[110px] text-right">
        <div className="font-bold text-gray-900">{formatEUR(fin.lease)}</div>
        {bars && <Bar width={bars.lease} cls={barCls ?? "bg-blue-500"} />}
      </td>
      <td className="py-2 px-3 align-middle min-w-[110px] text-right">
        <div className="font-medium text-gray-700">{formatEUR(fin.allIn)}</div>
        <Missing fin={fin} />
        {bars && <Bar width={bars.allIn} cls="bg-blue-300" />}
      </td>
      <td className="py-2 px-3 align-middle min-w-[130px] text-right">
        <div className="font-medium text-gray-700">{formatEUR(fin.totalOverTerm)}</div>
        <Missing fin={fin} />
        {bars && <Bar width={bars.totalOverTerm} cls={barCls ?? "bg-gray-400"} />}
      </td>
      <td className="py-2 px-3 align-middle text-right text-gray-600 whitespace-nowrap">
        {formatEUR(fin.regTax)}
      </td>
      <td className="py-2 px-3 align-middle text-right text-gray-600 whitespace-nowrap">
        {formatEUR(fin.annualTax)}
        <span className="text-gray-400 text-xs">/yr</span>
      </td>
      <td className="py-2 px-3 align-middle text-right text-gray-600 whitespace-nowrap">
        {ins.known ? (
          <>
            {formatEUR(ins.annual)}
            <span className="text-gray-400 text-xs">/yr</span>
          </>
        ) : ins.mtplKnown || ins.kaskoKnown ? (
          <span className="inline-flex items-center gap-1">
            {formatEUR(ins.annual)}
            <span className="text-gray-400 text-xs">/yr</span>
            <Badge tone="gray" size="xs">
              osaline
            </Badge>
          </span>
        ) : (
          <Badge tone="gray" size="xs">
            Pole hinnatud
          </Badge>
        )}
      </td>
    </>
  );
}

function SubLine({ car, fin, overridden }: { car: Car; fin: AllIn; overridden: boolean }) {
  return (
    <div className="text-xs text-gray-400 mt-0.5">
      {/* Rows stay one per variant; the model prefix ties sibling variants
          together (#8). */}
      {car.model ? car.model + " · " : ""}
      {car.co2} g/km · {car.mass} kg · {rateLabel(car, fin, overridden)}
    </div>
  );
}

export function ComparisonTable() {
  const { state, dispatch } = useStore();
  const [sort, setSort] = useState(DEFAULT_SORT);
  const { pinned, rows } = comparisonView(state);
  const sorted = sortRows(rows, sort.key, sort.dir);
  const selectedId = state.selectedCarId;
  const overridden = state.interestRateOverridden;

  const max = {
    lease: Math.max(1, ...rows.map((r) => r.fin.lease)),
    allIn: Math.max(1, ...rows.map((r) => r.fin.allIn)),
    totalOverTerm: Math.max(1, ...rows.map((r) => r.fin.totalOverTerm)),
  };
  const barsOf = (fin: AllIn): Bars => ({
    lease: (fin.lease / max.lease) * 100,
    allIn: (fin.allIn / max.allIn) * 100,
    totalOverTerm: (fin.totalOverTerm / max.totalOverTerm) * 100,
  });
  const barClsOf = (row: ComparisonRow) =>
    row.badge === "cheapest" ? "bg-green-500" : row.badge === "priciest" ? "bg-red-400" : undefined;

  const onSort = (key: SortKey) =>
    setSort(
      sort.key === key
        ? { key, dir: sort.dir === "ascending" ? "descending" : "ascending" }
        : { key, dir: "ascending" },
    );

  const compareButtons = (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500 hidden sm:inline">Priced at</span>
      <div className="flex gap-1">
        {presets.map((preset) => (
          <Button
            key={preset.id}
            active={state.comparePreset === preset.id}
            onClick={() =>
              dispatch({ type: "setComparePreset", presetId: preset.id })
            }
          >
            {preset.label}
          </Button>
        ))}
      </div>
    </div>
  );

  return (
    <Panel title="Model Comparison" actions={compareButtons}>
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-xs text-gray-400 uppercase tracking-wider">
              <th scope="col" className="py-2 pr-3 font-semibold">
                Model
              </th>
              {COLUMNS.map((c) => (
                <SortHeader
                  key={c.key}
                  label={c.label}
                  active={sort.key === c.key}
                  dir={sort.dir}
                  onSort={() => onSort(c.key)}
                />
              ))}
            </tr>
          </thead>
          {/* Pinned, never sorted or ranked: the build as configured, priced
              exactly like the Financial Summary. */}
          <tbody data-pinned-row="" className="border-b-2 border-blue-200">
            <tr className="bg-blue-50">
              <td className="py-2 pr-3 align-middle">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-gray-900">{pinned.car.name}</span>
                  <Badge tone="blue" size="xs">
                    Sinu konfiguratsioon
                  </Badge>
                </div>
                <SubLine car={pinned.car} fin={pinned.fin} overridden={overridden} />
              </td>
              <Cells fin={pinned.fin} />
            </tr>
          </tbody>
          <tbody>
            {sorted.map((row) => {
              const fuel = fuelInfo(row.car);
              const rowCls =
                row.car.id === selectedId ? "bg-blue-50/60" : "hover:bg-gray-50";
              return (
                <tr
                  key={row.car.id}
                  className={"border-t border-gray-100 transition-colors " + rowCls}
                >
                  <td className="py-2 pr-3 align-middle">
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
                        {row.badge === "cheapest" ? (
                          <Badge tone="green" size="xs">
                            Cheapest
                          </Badge>
                        ) : row.badge === "priciest" ? (
                          <Badge tone="red" size="xs">
                            Priciest
                          </Badge>
                        ) : null}
                      </div>
                      <SubLine car={row.car} fin={row.fin} overridden={overridden} />
                    </button>
                  </td>
                  <Cells fin={row.fin} bars={barsOf(row.fin)} barCls={barClsOf(row)} />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-gray-400 mt-3 space-y-1">
        <p>
          {overridden
            ? `Intress käsitsi: ${formatPercent(state.interestRate)} kõigile autodele.`
            : `Iga auto oma intressiga (marginaal + EURIBOR 3M ${formatPercent(rates.euribor3m)}).`}{" "}
          Terms: {state.downpaymentPercent}% down · {state.residualPercent}% residual ·{" "}
          {state.leaseTerm} mo.
        </p>
        <p>
          &ldquo;Total over term&rdquo; = downpayment + all monthly payments
          (registration tax is financed in them) + (Aastamaks + kindlustus)
          over the term; residual not included.
        </p>
        <p>Cheapest/Priciest: total over term, only cars with full insurance quotes.</p>
      </div>
    </Panel>
  );
}
