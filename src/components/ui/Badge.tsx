import type { ReactNode } from "react";
import { cn } from "./cn.ts";

// Pill labels used across the app (Included, Recommended, Required, Est.,
// Cheapest/Priciest, Configured/Current, Sisaldub, …). One place for the
// tone → color mapping so the scattered class strings don't drift.
export type BadgeTone =
  | "green"
  | "amber"
  | "amberSoft" // translucent amber for the dark Financial Summary ("Est.")
  | "blue"
  | "purple"
  | "gray"
  | "graySoft" // translucent gray for the dark Financial Summary ("Pole hinnatud")
  | "red";

const TONES: Record<BadgeTone, string> = {
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-800",
  amberSoft: "bg-amber-400/20 text-amber-300",
  blue: "bg-blue-100 text-blue-800",
  purple: "bg-purple-100 text-purple-800",
  gray: "bg-gray-200 text-gray-700",
  graySoft: "bg-white/10 text-gray-300",
  red: "bg-red-100 text-red-600",
};

interface BadgeProps {
  tone?: BadgeTone;
  uppercase?: boolean;
  /** Slightly smaller padding used by the tiny inline tags (10px). */
  size?: "xs" | "sm";
  className?: string;
  children: ReactNode;
}

export function Badge({
  tone = "gray",
  uppercase = false,
  size = "sm",
  className,
  children,
}: BadgeProps) {
  const sizeCls =
    size === "xs"
      ? "text-[10px] px-2 py-0.5"
      : "text-[10px] sm:text-xs px-2 py-0.5 sm:px-2.5 sm:py-1";
  return (
    <span
      className={cn(
        "font-bold rounded-full whitespace-nowrap",
        sizeCls,
        uppercase && "uppercase",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
