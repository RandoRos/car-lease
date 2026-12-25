import type { Car } from "../domain/types.ts";
import { activeCars } from "../domain/cars.ts";
import { formatEUR } from "../domain/format.ts";
import { discountedBase } from "../domain/pricing.ts";
import {
  selectedCar,
  useAppState,
  useTransitionDispatch,
} from "../store/store.tsx";
import { FuelBadge } from "./FuelBadge.tsx";
import { LiftCard } from "./ui/LiftCard.tsx";
import { Panel } from "./ui/Panel.tsx";

// Compact card: brand + fuel, name, then final price / discount / power. The
// base price lives in the Financial Summary, which stays visible (#24). The
// body is a flex column so a variant <select> (#8) can be one more row.
function Card({ car, isSelected }: { car: Car; isSelected: boolean }) {
  const dispatch = useTransitionDispatch();
  return (
    <LiftCard selected={isSelected} density="compact">
      <input
        type="radio"
        name="carModel"
        checked={isSelected}
        onChange={() => dispatch({ type: "selectCar", carId: car.id })}
        // sr-only, not hidden: display:none took the radios out of the tab
        // order, so the picker wasn't keyboard reachable.
        className="sr-only"
      />
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 truncate">
            {car.brand}
          </span>
          <FuelBadge car={car} size="sm" />
        </div>
        <span className="text-sm font-semibold leading-snug text-gray-900">
          {car.name}
        </span>
        <div className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
          <span className="font-bold text-gray-900">
            {formatEUR(discountedBase(car))}
          </span>
          <span
            className={
              "text-xs font-medium " +
              (car.discount > 0 ? "text-green-600" : "text-gray-400")
            }
          >
            -{formatEUR(car.discount)}
          </span>
          <span className="text-xs text-gray-500">
            · {car.powerKw ? car.powerKw + " kW" : "—"}
          </span>
        </div>
      </div>
    </LiftCard>
  );
}

// cars.ts order with each brand pulled together at its first appearance (the
// list isn't brand-contiguous: X5 comes after the GLC). Same order the old
// per-brand rows showed, so arrow keys walk the cars as before.
function byBrand(list: Car[]): Car[] {
  const brands: string[] = [];
  for (const car of list) if (!brands.includes(car.brand)) brands.push(car.brand);
  return brands.flatMap((b) => list.filter((car) => car.brand === b));
}

export function ModelPicker() {
  const state = useAppState();
  const selected = selectedCar(state);
  // lg drops to two columns because the main column is only ~630px wide at
  // 1024.
  return (
    <Panel step={1} title="Select Model">
      <div
        role="radiogroup"
        aria-label="Model"
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3"
      >
        {byBrand(activeCars).map((c) => (
          <Card key={c.id} car={c} isSelected={c.id === selected.id} />
        ))}
      </div>
    </Panel>
  );
}
