import type { SelectHTMLAttributes } from "react";
import { cn } from "./cn.ts";

// The styled <select> used by the option group dropdowns and the lease term.
//   - "md": the original roomy size.
//   - "sm": compact rows. Stays 16px on phones (text-base) because iOS Safari
//     zooms the page when focusing a control with a smaller font.
interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  size?: "sm" | "md";
}

const BASE =
  "block w-full text-gray-900 border border-gray-300 rounded-lg bg-gray-50 focus:ring-blue-500 focus:border-blue-500 transition-colors";
const SIZES = {
  sm: "px-3 py-1.5 text-base sm:text-sm",
  md: "px-4 py-2.5 text-base",
};

export function Select({ size = "md", className, children, ...rest }: SelectProps) {
  return (
    <select className={cn(BASE, SIZES[size], className)} {...rest}>
      {children}
    </select>
  );
}
