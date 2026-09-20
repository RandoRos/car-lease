import type { Fuel } from "./types.ts";

// SVG path data for the inline fuel icons (rendered inside a shared <svg>).
export const FUEL_ICONS = {
  pump:
    '<path d="M3 22V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v18"/><path d="M2 22h13"/><path d="M6 6h5"/><path d="M13 11h2a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0V9.5L17 6"/>',
  droplet:
    '<path d="M12 2.7s5.5 5.6 5.5 9.8a5.5 5.5 0 1 1-11 0C6.5 8.3 12 2.7 12 2.7z"/>',
  plug:
    '<path d="M9 2v6"/><path d="M15 2v6"/><path d="M6 8h12v3a6 6 0 0 1-6 6 6 6 0 0 1-6-6V8z"/><path d="M12 17v5"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
} as const;

export interface FuelInfo {
  label: string;
  badge: string;
  icon: string;
}

export const fuelTypes: Record<Fuel, FuelInfo> = {
  petrol: {
    label: "Petrol",
    badge: "bg-gray-100 text-gray-700 border-gray-200",
    icon: FUEL_ICONS.pump,
  },
  diesel: {
    label: "Diesel",
    badge: "bg-gray-100 text-gray-700 border-gray-200",
    icon: FUEL_ICONS.droplet,
  },
  phev: {
    label: "Plug-in Hybrid",
    badge: "bg-green-100 text-green-700 border-green-200",
    icon: FUEL_ICONS.plug,
  },
  electric: {
    label: "Electric",
    badge: "bg-sky-100 text-sky-700 border-sky-200",
    icon: FUEL_ICONS.bolt,
  },
};

import type { Car } from "./types.ts";

export function fuelInfo(car: Car): FuelInfo {
  return (
    fuelTypes[car.fuel] || {
      label: car.fuel || "—",
      badge: "bg-gray-100 text-gray-700 border-gray-200",
      icon: FUEL_ICONS.pump,
    }
  );
}
