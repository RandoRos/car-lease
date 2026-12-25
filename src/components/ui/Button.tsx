import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn.ts";

// Two button shapes the app actually uses:
//   - "pill": the preset / compare toggles. Pass `active` for the selected
//     state (blue fill) vs the unselected outline.
//   - "outline": the Header and baseline-form reset buttons (rounded,
//     hover-blue; dimmed while disabled).
type Variant = "pill" | "outline";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  /** For variant="pill": selected state. */
  active?: boolean;
  /** Slightly larger pill padding (OptionsPanel presets). */
  size?: "sm" | "md";
  children: ReactNode;
}

const PILL_ACTIVE = "bg-blue-600 text-white border-blue-600 shadow-sm";
const PILL_IDLE =
  "bg-white text-gray-600 border-gray-200 hover:border-blue-400 hover:text-blue-600";

export function Button({
  variant = "pill",
  active = false,
  size = "sm",
  className,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  let cls: string;
  if (variant === "pill") {
    const pad = size === "md" ? "px-3.5 py-1.5 text-sm" : "px-3 py-1.5 text-xs";
    cls = cn(
      pad,
      "font-semibold rounded-full border transition-all duration-200",
      active ? PILL_ACTIVE : PILL_IDLE,
    );
  } else {
    cls =
      "inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-gray-700 bg-white border border-gray-200 rounded-full hover:border-blue-400 hover:text-blue-600 transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none";
  }
  return (
    <button type={type} className={cn(cls, className)} {...rest}>
      {children}
    </button>
  );
}
