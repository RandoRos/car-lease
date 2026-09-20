import type { Car } from "../domain/types.ts";
import { fuelInfo } from "../domain/fuels.ts";

// The fuel `icon` is a trusted static string of <path> elements (see
// domain/fuels.ts) — safe to inject as inner SVG markup.
export function FuelBadge({ car }: { car: Car }) {
  const fuel = fuelInfo(car);
  return (
    <span
      className={
        "shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border " +
        fuel.badge
      }
    >
      <svg
        className="w-3.5 h-3.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: fuel.icon }}
      />
      {fuel.label}
    </span>
  );
}
