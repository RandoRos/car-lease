import { formatDelta, formatEUR } from "../domain/format.ts";
import { comparisonCaveats } from "../domain/tco.ts";
import {
  selectedAllIn,
  selectedCar,
  selectedComparison,
  useAppState,
} from "../store/store.tsx";
import { AnimatedNumber } from "./ui/AnimatedNumber.tsx";
import { Badge } from "./ui/Badge.tsx";

export function MobileBar() {
  const state = useAppState();
  const car = selectedCar(state);
  // Same selectors as the Financial Summary and TCO, so the delta matches.
  const fin = selectedAllIn(state);
  const cmp = selectedComparison(state);
  const caveats = comparisonCaveats(cmp);
  const deltaCls =
    cmp.delta > 0
      ? "text-red-300"
      : cmp.delta < 0
        ? "text-green-300"
        : "text-gray-400";

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-gray-900 text-white border-t border-gray-700 shadow-[0_-4px_20px_rgba(0,0,0,0.25)] px-4 py-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[11px] text-gray-400 uppercase tracking-wide truncate">
          {car.name} · Kokku kuus
        </div>
        <div className="flex items-baseline gap-2 flex-wrap [view-transition-name:monthly-mobile]">
          <AnimatedNumber
            value={fin.allIn}
            format={formatEUR}
            animateKey={[state.selectedCarId, state.selectedOptionIds]}
            className="text-xl font-extrabold"
          />
          <span data-allin-delta={formatDelta(cmp.delta)} className={"text-xs font-bold " + deltaCls}>
            {formatDelta(cmp.delta)}/mo vs current
          </span>
          {caveats.length > 0 && (
            <Badge tone="graySoft" size="xs">
              <span aria-hidden="true">osaline</span>
              <span className="sr-only">{caveats.join(", ")}</span>
            </Badge>
          )}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="text-[11px] text-gray-400 uppercase tracking-wide">
          Aastamaks
        </div>
        <div className="text-sm font-semibold">
          {formatEUR(fin.annualTax)}
          <span className="text-gray-400">/yr</span>
        </div>
      </div>
    </div>
  );
}
