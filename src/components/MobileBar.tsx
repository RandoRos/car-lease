import { formatDelta, formatEUR } from "../domain/format.ts";
import { leaseBreakdown, totalPrice } from "../domain/pricing.ts";
import { computeTaxFor } from "../domain/tax.ts";
import { taxConfig } from "../domain/taxConfig.ts";
import { selectedCar, selectedOptions, useStore } from "../store/store.tsx";
import { AnimatedNumber } from "./ui/AnimatedNumber.tsx";

export function MobileBar() {
  const { state } = useStore();
  const car = selectedCar(state);
  const opts = selectedOptions(state);
  const price = totalPrice(car, opts, taxConfig);
  const { monthly } = leaseBreakdown(price, state);
  const annualTax = computeTaxFor(car, taxConfig.annual);
  const monthlyDelta = monthly - state.currentCar.monthlyPayment;

  const deltaCls =
    monthlyDelta > 0
      ? "text-red-300"
      : monthlyDelta < 0
        ? "text-green-300"
        : "text-gray-400";

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-gray-900 text-white border-t border-gray-700 shadow-[0_-4px_20px_rgba(0,0,0,0.25)] px-4 py-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[11px] text-gray-400 uppercase tracking-wide">
          {car.name} · Monthly
        </div>
        <div className="flex items-baseline gap-2 [view-transition-name:monthly-mobile]">
          <AnimatedNumber
            value={monthly}
            format={formatEUR}
            animateKey={[state.selectedCarId, state.selectedOptionIds]}
            className="text-xl font-extrabold"
          />
          <span className={"text-xs font-bold " + deltaCls}>
            {formatDelta(monthlyDelta)}
          </span>
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="text-[11px] text-gray-400 uppercase tracking-wide">
          Aastamaks
        </div>
        <div className="text-sm font-semibold">
          {formatEUR(annualTax)}
          <span className="text-gray-400">/yr</span>
        </div>
      </div>
    </div>
  );
}
