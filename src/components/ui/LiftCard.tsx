import type { ReactNode } from "react";
import { cn } from "./cn.ts";

// Selectable card that lifts and tips back slightly on hover AND on keyboard
// focus of any control inside it (has-focus-visible), so keyboard users get
// the same affordance. Static CSS, no pointer tracking.
//   - hover: only matches under @media (hover: hover) in Tailwind v4, so
//     touch devices never get a stuck lifted card.
//   - motion-safe: keeps the movement off under reduced motion; the shadow
//     and focus ring still show.
// `as="div"` is for cards whose content holds its own controls (e.g. a
// variant <select>) that must not sit inside a radio's <label>.

interface LiftCardProps {
  as?: "label" | "div";
  selected?: boolean;
  /** "compact": smaller padding and radius for the dense model grid. */
  density?: "default" | "compact";
  className?: string;
  children: ReactNode;
}

const BASE =
  "relative flex h-full flex-col border-2 cursor-pointer transition-all duration-200";
const DENSITY = {
  default: "p-4 rounded-xl",
  compact: "p-3 rounded-lg",
};
const SELECTED = "border-blue-600 bg-blue-50/50 shadow-md";
const IDLE = "border-gray-100 hover:border-blue-300 hover:bg-gray-50";
// The same lift for hover and focus; keep the two lists in step.
const LIFT =
  "hover:shadow-lg motion-safe:hover:-translate-y-1 motion-safe:hover:rotate-x-2 " +
  "has-focus-visible:shadow-lg motion-safe:has-focus-visible:-translate-y-1 motion-safe:has-focus-visible:rotate-x-2 " +
  "has-focus-visible:ring-2 has-focus-visible:ring-blue-500 has-focus-visible:ring-offset-2";

export function LiftCard({
  as: Root = "label",
  selected = false,
  density = "default",
  className,
  children,
}: LiftCardProps) {
  // Perspective on a per-card wrapper (not the grid) so every card tips
  // around its own centre instead of skewing toward the grid's middle.
  return (
    <div className="perspective-midrange">
      <Root className={cn(BASE, DENSITY[density], selected ? SELECTED : IDLE, LIFT, className)}>
        {children}
      </Root>
    </div>
  );
}
