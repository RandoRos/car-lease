import type { ReactNode } from "react";
import { formatDelta, formatEUR } from "../domain/format.ts";
import { comparisonCaveats, currentCosts } from "../domain/tco.ts";
import {
  selectedAllIn,
  selectedCar,
  selectedComparison,
  useAppState,
} from "../store/store.tsx";
import { Badge } from "./ui/Badge.tsx";
import { CollapsiblePanel } from "./ui/Panel.tsx";
import { BaselineForm } from "./BaselineForm.tsx";

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-700 font-medium">{children}</span>
    </div>
  );
}

function NotQuoted() {
  return (
    <Badge tone="gray" size="xs">
      Pole hinnatud
    </Badge>
  );
}

function deltaCls(d: number): string {
  return d > 0 ? "text-red-600" : d < 0 ? "text-green-600" : "text-gray-400";
}

function Figure({
  label,
  value,
  delta,
  unit,
}: {
  label: string;
  value: number;
  delta?: number;
  unit?: string;
}) {
  return (
    <div className="p-3 rounded-lg bg-white border border-gray-100">
      <div className="text-[10px] uppercase tracking-wider text-gray-400">{label}</div>
      <div className="text-2xl font-extrabold text-gray-900 mt-0.5">{formatEUR(value)}</div>
      {delta != null && (
        <div className={"text-xs font-semibold mt-0.5 " + deltaCls(delta)}>
          {formatDelta(delta)}/{unit} vs current
        </div>
      )}
    </div>
  );
}

function CardHead({ label, configured }: { label: string; configured: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-semibold text-gray-900">{label}</span>
      {configured ? (
        <Badge tone="blue" size="xs" uppercase>
          Configured
        </Badge>
      ) : (
        <Badge tone="gray" size="xs" uppercase>
          Current
        </Badge>
      )}
    </div>
  );
}

export function Tco() {
  const state = useAppState();
  const car = selectedCar(state);
  // The same selectors as the Financial Summary and the mobile bar (#40).
  const fin = selectedAllIn(state);
  const cmp = selectedComparison(state);
  const cur = currentCosts(state.currentCar);
  const caveats = comparisonCaveats(cmp);
  const ins = fin.insurance;
  const insExcluded = cmp.excludes.mtpl || cmp.excludes.kasko;
  const hasRunning = cur.running.total > 0;

  // Collapsed by default (#24) to keep the page short, with the all-in figure
  // and its delta in the heading so the key number stays in view.
  const summary = (
    <div className="flex items-baseline flex-wrap gap-x-2 text-sm">
      <span className="text-xs text-gray-500">Kokku kuus</span>
      <span className="font-bold text-gray-900">{formatEUR(fin.allIn)}</span>
      <span data-allin-delta={formatDelta(cmp.delta)} className={"text-xs font-semibold " + deltaCls(cmp.delta)}>
        {formatDelta(cmp.delta)}/mo vs current
      </span>
      {caveats.length > 0 && (
        <span className="text-xs text-amber-700">{caveats.join(" · ")}</span>
      )}
    </div>
  );

  return (
    <CollapsiblePanel title="Total Cost of Ownership" summary={summary}>
      <p className="text-xs text-gray-500 mb-3">
        Kokku kuus = Liising + Aastamaks / 12 + kindlustus / 12. The comparison
        counts only what is known for both cars: an insurance part without a
        quote is left out on both sides, and fuel, maintenance and other costs
        aren&rsquo;t modelled for the configured car yet. Edit your current-car
        numbers in the Current card (saved in this browser).
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-3">
          <CardHead label={car.name} configured />
          <div className="grid grid-cols-2 gap-3">
            <Figure label="Kokku kuus" value={fin.allIn} delta={cmp.delta} unit="mo" />
            <Figure label="Aastas" value={fin.allIn * 12} delta={cmp.delta * 12} unit="yr" />
          </div>
          {caveats.length > 0 && (
            <div className="text-xs text-amber-700">{caveats.join(" · ")}</div>
          )}
          <div className="pt-2 border-t border-gray-200 space-y-1">
            <Line label="Liising (€/mo)">{formatEUR(fin.lease)}</Line>
            <Line label="Aastamaks (€/yr)">{formatEUR(fin.annualTax)}</Line>
            <Line label="Liikluskindlustus (€/yr)">
              {ins.mtplKnown ? formatEUR(ins.mtplAnnual) : <NotQuoted />}
            </Line>
            <Line label="Kasko (€/mo)">
              {ins.kaskoKnown ? formatEUR(ins.kaskoMonthly) : <NotQuoted />}
            </Line>
            {hasRunning && (
              <Line label="Kütus / hooldus / muu">— (pole modelleeritud)</Line>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-3">
          <CardHead label={state.currentCar.label || "Current car"} configured={false} />
          <div className="grid grid-cols-2 gap-3">
            <Figure label="Kokku kuus" value={cur.allIn} />
            <Figure label="Aastas" value={cur.allIn * 12} />
          </div>
          {(insExcluded || hasRunning) && (
            <div className="space-y-0.5 text-xs text-gray-500">
              {insExcluded && (
                <div>
                  Võrdluses: <span className="font-medium text-gray-700">{formatEUR(cmp.current)}/mo</span>
                </div>
              )}
              {hasRunning && (
                <div>
                  Koos kütuse/hoolduse/muuga:{" "}
                  <span className="font-medium text-gray-700">{formatEUR(cur.allInWithRunning)}/mo</span>
                </div>
              )}
            </div>
          )}
          <div className="pt-2 border-t border-gray-200 space-y-1">
            <Line label="Liising (€/mo)">{formatEUR(cur.lease)}</Line>
            <Line label="Aastamaks (€/yr)">{formatEUR(cur.annualTax)}</Line>
            <Line label="Liikluskindlustus (€/yr)">{formatEUR(cur.insurance.mtplAnnual)}</Line>
            <Line label="Kasko (€/mo)">{formatEUR(cur.insurance.kaskoMonthly)}</Line>
            {cur.running.fuel > 0 && (
              <Line label="Fuel / charging (€/mo)">{formatEUR(cur.running.fuel)}</Line>
            )}
            {cur.running.maintenance > 0 && (
              <Line label="Maintenance (€/mo)">{formatEUR(cur.running.maintenance)}</Line>
            )}
            {cur.running.other > 0 && (
              <Line label="Other (€/mo)">{formatEUR(cur.running.other)}</Line>
            )}
          </div>
          <BaselineForm />
        </div>
      </div>
    </CollapsiblePanel>
  );
}
