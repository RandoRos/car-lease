import type { ReactNode } from "react";
import { cn } from "./cn.ts";

// The label + control + hint block repeated for each slider in LeaseParams
// and each input in the baseline form. `value` is the right-aligned readout
// (e.g. "10%"); `hint` is the small grey line under the control (e.g.
// "Amount: 5 000 €"). `error` replaces the hint, in red, while set.
interface FieldProps {
  label: string;
  /** Id of the control, so clicking the label focuses it. */
  htmlFor?: string;
  /** Right-aligned readout shown next to the label. */
  value?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** "compact": tighter label row for the one-row lease controls. */
  density?: "default" | "compact";
  children: ReactNode;
}

const DENSITY = {
  default: { row: "mb-2", label: "text-sm", value: "" },
  compact: { row: "mb-1", label: "text-xs", value: "text-sm" },
};

export function Field({
  label,
  htmlFor,
  value,
  hint,
  error,
  density = "default",
  children,
}: FieldProps) {
  const d = DENSITY[density];
  return (
    <div className="min-w-0">
      <div className={cn("flex justify-between items-baseline gap-2", d.row)}>
        <label htmlFor={htmlFor} className={cn("block font-medium text-gray-700", d.label)}>
          {label}
        </label>
        {value != null && (
          <span className={cn("font-bold text-blue-600", d.value)}>{value}</span>
        )}
      </div>
      {children}
      {error != null ? (
        <div className="text-xs text-red-600 mt-1">{error}</div>
      ) : (
        hint != null && <div className="text-xs text-gray-400 mt-1">{hint}</div>
      )}
    </div>
  );
}
