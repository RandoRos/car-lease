import type { Car } from "../domain/types.ts";
import { activeCars } from "../domain/cars.ts";
import { formatEUR } from "../domain/format.ts";
import {
  selectedCar,
  useAppState,
  useTransitionDispatch,
} from "../store/store.tsx";
import { FuelBadge } from "./FuelBadge.tsx";
import { LiftCard } from "./ui/LiftCard.tsx";

interface BrandGroup {
  brand: string;
  cars: Car[];
}

function carsByBrand(list: Car[]): BrandGroup[] {
  const groups: BrandGroup[] = [];
  const byBrand: Record<string, BrandGroup> = {};
  for (const car of list) {
    const brand = car.brand || "Other";
    if (!byBrand[brand]) {
      byBrand[brand] = { brand, cars: [] };
      groups.push(byBrand[brand]);
    }
    byBrand[brand].cars.push(car);
  }
  return groups;
}

function Card({ car, isSelected }: { car: Car; isSelected: boolean }) {
  const dispatch = useTransitionDispatch();
  return (
    <LiftCard selected={isSelected}>
      <input
        type="radio"
        name="carModel"
        checked={isSelected}
        onChange={() => dispatch({ type: "selectCar", carId: car.id })}
        // sr-only, not hidden: display:none took the radios out of the tab
        // order, so the picker wasn't keyboard reachable.
        className="sr-only"
      />
      <div className="flex items-start justify-between gap-2">
        <span className="font-bold text-lg text-gray-900">{car.name}</span>
        <FuelBadge car={car} />
      </div>
      <div className="mt-2 space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Base Price:</span>
          <span className="font-medium">{formatEUR(car.basePrice)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-green-600">Discount:</span>
          <span className="font-medium text-green-600">
            -{formatEUR(car.discount)}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Power:</span>
          <span className="font-medium">
            {car.powerKw ? car.powerKw + " kW" : "—"}
          </span>
        </div>
      </div>
    </LiftCard>
  );
}

export function ModelPicker() {
  const state = useAppState();
  const selected = selectedCar(state);
  const groups = carsByBrand(activeCars);
  return (
    <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
      <div className="flex items-center mb-4">
        <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3">
          1
        </div>
        <h2 className="text-xl font-semibold text-gray-800">Select Model</h2>
      </div>
      <div className="space-y-6">
        {groups.map((group) => (
          <div key={group.brand}>
            <div className="flex items-center gap-3 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                {group.brand}
              </h3>
              <div className="flex-1 h-px bg-gray-100" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {group.cars.map((c) => (
                <Card key={c.id} car={c} isSelected={c.id === selected.id} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
