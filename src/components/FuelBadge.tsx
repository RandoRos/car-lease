import type { Car } from "../domain/types.ts";
import { fuelInfo } from "../domain/fuels.ts";
import { cn } from "./ui/cn.ts";

// "sm" is the compact model-card size.
const SIZES = {
  sm: { pill: "gap-1 text-[11px] px-2 py-0.5", icon: "w-3 h-3" },
  md: { pill: "gap-1.5 text-xs px-2.5 py-1", icon: "w-3.5 h-3.5" },
};

// The fuel `icon` is a trusted static string of <path> elements (see
// domain/fuels.ts) — safe to inject as inner SVG markup.
export function FuelBadge({ car, size = "md" }: { car: Car; size?: "sm" | "md" }) {
  const fuel = fuelInfo(car);
  const s = SIZES[size];
  return (
    <span
      className={cn(
        "shrink-0 inline-flex items-center font-semibold rounded-full border",
        s.pill,
        fuel.badge,
      )}
    >
      <svg
        className={s.icon}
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
