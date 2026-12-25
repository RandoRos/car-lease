import type { ReactNode } from "react";
import { formatDelta, formatEUR } from "../domain/format.ts";
import { leaseBreakdown, totalPrice } from "../domain/pricing.ts";
import { computeTaxFor } from "../domain/tax.ts";
import { taxConfig } from "../domain/taxConfig.ts";
import { insuranceFor, insuranceForCurrent } from "../domain/insurance.ts";
import type { CurrentCar } from "../domain/types.ts";
import type { AppState } from "../store/store.tsx";
import { selectedCar, selectedOptions, useStore } from "../store/store.tsx";
import { Badge } from "./ui/Badge.tsx";
import { CollapsiblePanel } from "./ui/Panel.tsx";
import { BaselineForm } from "./BaselineForm.tsx";

interface TcoRow {
  label: string;
  lease: number;
  annualTax: number;
  mtpl: number;
  kasko: number;
  insurance: number;
  fuel: number;
  maintenance: number;
  other: number;
  monthly: number;
  yearly: number;
}

function computeConfigured(state: AppState): TcoRow {
  const car = selectedCar(state);
  const opts = selectedOptions(state);
  const price = totalPrice(car, opts, taxConfig);
  const { monthly } = leaseBreakdown(price, state);
  const annualTax = computeTaxFor(car, taxConfig.annual);
  const ins = insuranceFor(car);
  const mtpl = ins.mtplAnnual;
  const kasko = ins.kaskoMonthly; // monthly €
  const insurance = ins.annual; // combined annual €
  const monthlyTotal = monthly + (annualTax + insurance) / 12;
  return {
    label: car.name,
    lease: monthly,
    annualTax,
    mtpl,
    kasko,
    insurance,
    fuel: 0,
    maintenance: 0,
    other: 0,
    monthly: monthlyTotal,
    yearly: monthlyTotal * 12,
  };
}

function computeCurrent(c: CurrentCar): TcoRow {
  const lease = c.monthlyPayment || 0;
  const annualTax = c.annualTax || 0;
  const ins = insuranceForCurrent(c);
  const mtpl = ins.mtplAnnual;
  const kasko = ins.kaskoMonthly; // monthly €
  const insurance = ins.annual; // combined annual €
  const fuel = c.fuelPerMonth || 0;
  const maintenance = c.maintenancePerMonth || 0;
  const other = c.otherPerMonth || 0;
  const monthlyTotal =
    lease + fuel + maintenance + other + (annualTax + insurance) / 12;
  return {
    label: c.label || "Current car",
    lease,
    annualTax,
    mtpl,
    kasko,
    insurance,
    fuel,
    maintenance,
    other,
    monthly: monthlyTotal,
    yearly: monthlyTotal * 12,
  };
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-700 font-medium">{formatEUR(value)}</span>
    </div>
  );
}

function deltaCls(d: number | null): string {
  return d == null
    ? ""
    : d > 0
      ? "text-red-600"
      : d < 0
        ? "text-green-600"
        : "text-gray-400";
}

function TcoCard({
  row,
  deltaVsMonthly,
  deltaVsYearly,
  isConfigured,
  children,
}: {
  row: TcoRow;
  deltaVsMonthly: number | null;
  deltaVsYearly: number | null;
  isConfigured: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-gray-900">{row.label}</span>
        {isConfigured ? (
          <Badge tone="blue" size="xs" uppercase>
            Configured
          </Badge>
        ) : (
          <Badge tone="gray" size="xs" uppercase>
            Current
          </Badge>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-lg bg-white border border-gray-100">
          <div className="text-[10px] uppercase tracking-wider text-gray-400">
            Per month
          </div>
          <div className="text-2xl font-extrabold text-gray-900 mt-0.5">
            {formatEUR(row.monthly)}
          </div>
          {deltaVsMonthly != null && (
            <div className={"text-xs font-semibold mt-0.5 " + deltaCls(deltaVsMonthly)}>
              {formatDelta(deltaVsMonthly)}/mo vs current
            </div>
          )}
        </div>
        <div className="p-3 rounded-lg bg-white border border-gray-100">
          <div className="text-[10px] uppercase tracking-wider text-gray-400">
            Per year
          </div>
          <div className="text-2xl font-extrabold text-gray-900 mt-0.5">
            {formatEUR(row.yearly)}
          </div>
          {deltaVsYearly != null && (
            <div className={"text-xs font-semibold mt-0.5 " + deltaCls(deltaVsYearly)}>
              {formatDelta(deltaVsYearly)}/yr vs current
            </div>
          )}
        </div>
      </div>
      <div className="pt-2 border-t border-gray-200 space-y-1">
        <Line label="Lease / loan (€/mo)" value={row.lease} />
        <Line label="Aastamaks (€/yr)" value={row.annualTax} />
        <Line label="Liikluskindlustus (€/yr)" value={row.mtpl} />
        <Line label="Kasko (€/mo)" value={row.kasko} />
        {row.fuel > 0 && <Line label="Fuel / charging (€/mo)" value={row.fuel} />}
        {row.maintenance > 0 && (
          <Line label="Maintenance (€/mo)" value={row.maintenance} />
        )}
        {row.other > 0 && <Line label="Other (€/mo)" value={row.other} />}
      </div>
      {children}
    </div>
  );
}

export function Tco() {
  const { state } = useStore();
  const configured = computeConfigured(state);
  const current = computeCurrent(state.currentCar);
  const deltaMonthly = configured.monthly - current.monthly;
  const deltaYearly = configured.yearly - current.yearly;

  // Collapsed by default (#24) to keep the page short, with the configured
  // monthly total and its delta in the heading so the key figure stays in
  // view without opening it.
  const summary = (
    <div className="flex items-baseline gap-2 text-sm">
      <span className="text-xs text-gray-500">Per month</span>
      <span className="font-bold text-gray-900">{formatEUR(configured.monthly)}</span>
      <span className={"text-xs font-semibold " + deltaCls(deltaMonthly)}>
        {formatDelta(deltaMonthly)}/mo vs current
      </span>
    </div>
  );

  return (
    <CollapsiblePanel title="Total Cost of Ownership" summary={summary}>
      <p className="text-xs text-gray-500 mb-3">
        All recurring costs pro-rated. Edit your current-car numbers in the
        Current card (saved in this browser).
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TcoCard
          row={configured}
          deltaVsMonthly={deltaMonthly}
          deltaVsYearly={deltaYearly}
          isConfigured
        />
        <TcoCard
          row={current}
          deltaVsMonthly={null}
          deltaVsYearly={null}
          isConfigured={false}
        >
          <BaselineForm />
        </TcoCard>
      </div>
    </CollapsiblePanel>
  );
}
