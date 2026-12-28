import type { Car } from "../domain/types.ts";
import { activeCars } from "../domain/cars.ts";
import { formatEUR } from "../domain/format.ts";
import { discountedBase } from "../domain/pricing.ts";
import {
  selectedCar,
  useAppState,
  useTransitionDispatch,
} from "../store/store.tsx";
import {
  cardTitle,
  modelsByBrand,
  modelsFor,
  shownVariant,
  variantOptionLabel,
  type CardTitle,
  type CarModel,
} from "../domain/models.ts";
import { FuelBadge } from "./FuelBadge.tsx";
import { LiftCard } from "./ui/LiftCard.tsx";
import { Panel } from "./ui/Panel.tsx";
import { Select } from "./ui/Select.tsx";

// Compact card body: brand + fuel, title, then final price / discount /
// power. The base price lives in the Financial Summary, which stays visible
// (#24). A flex column, so the variant <select> (#8) is one more row below.
function CardBody({ car, title }: { car: Car; title: CardTitle }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 truncate">
          {car.brand}
        </span>
        <FuelBadge car={car} size="sm" />
      </div>
      <span className="text-sm font-semibold leading-snug text-gray-900">
        {title.name}
        {title.variant && (
          <>
            {" "}
            <span className="font-normal text-gray-600">{title.variant}</span>
          </>
        )}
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
  );
}

function CarRadio({ car, isSelected }: { car: Car; isSelected: boolean }) {
  const dispatch = useTransitionDispatch();
  return (
    <input
      type="radio"
      name="carModel"
      checked={isSelected}
      onChange={() => dispatch({ type: "selectCar", carId: car.id })}
      // sr-only, not hidden: display:none took the radios out of the tab
      // order, so the picker wasn't keyboard reachable.
      className="sr-only"
    />
  );
}

// A standalone car, or a model with a single active variant.
function Card({ car, isSelected }: { car: Car; isSelected: boolean }) {
  return (
    <LiftCard selected={isSelected} density="compact">
      <CarRadio car={car} isSelected={isSelected} />
      <CardBody car={car} title={{ name: car.name }} />
    </LiftCard>
  );
}

// A model with 2+ active variants. The radio selects the shown variant; the
// <select> sits outside the radio's <label> (LiftCard as="div"), because a
// select inside a label that targets a radio has unclear click semantics.
// All radios share name="carModel", so the grid stays one Tab stop and the
// select is a second one on this card only.
function ModelCard({
  model,
  selectedCarId,
}: {
  model: CarModel;
  selectedCarId: string;
}) {
  const dispatch = useTransitionDispatch();
  const car = shownVariant(model, selectedCarId);
  const isSelected = car.id === selectedCarId;
  return (
    <LiftCard as="div" selected={isSelected} density="compact">
      <label className="cursor-pointer">
        <CarRadio car={car} isSelected={isSelected} />
        <CardBody car={car} title={cardTitle(model, car)} />
      </label>
      <Select
        size="sm"
        aria-label={model.label + " variant"}
        value={car.id}
        onChange={(e) => dispatch({ type: "selectCar", carId: e.target.value })}
        className="mt-2 min-w-0 cursor-pointer"
      >
        {model.variants.map((v) => (
          <option key={v.id} value={v.id}>
            {variantOptionLabel(v)}
          </option>
        ))}
      </Select>
    </LiftCard>
  );
}

export function ModelPicker() {
  const state = useAppState();
  const selected = selectedCar(state);
  // Brands pulled together at their first appearance, models at their first
  // active variant's catalogue position (domain/models.ts), so arrow keys
  // walk the cards in the same order as before #8.
  const models = modelsByBrand(modelsFor(activeCars)).flatMap((g) => g.models);
  // lg drops to two columns because the main column is only ~630px wide at
  // 1024.
  return (
    <Panel step={1} title="Select Model">
      <div
        role="radiogroup"
        aria-label="Model"
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3"
      >
        {models.map((m) =>
          m.variants.length > 1 ? (
            <ModelCard key={m.key} model={m} selectedCarId={selected.id} />
          ) : (
            <Card
              key={m.key}
              car={m.variants[0]}
              isSelected={m.variants[0].id === selected.id}
            />
          ),
        )}
      </div>
    </Panel>
  );
}
