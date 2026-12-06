import type { ReactNode } from "react";

// The label + control + hint block repeated for each slider in LeaseParams.
// `value` is the right-aligned readout (e.g. "10%"); `hint` is the small
// grey line under the control (e.g. "Amount: 5 000 €").
interface FieldProps {
  label: string;
  /** Right-aligned readout shown next to the label. */
  value?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}

export function Field({ label, value, hint, children }: FieldProps) {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>
        {value != null && (
          <span className="font-bold text-blue-600">{value}</span>
        )}
      </div>
      {children}
      {hint != null && (
        <div className="text-xs text-gray-400 mt-1">{hint}</div>
      )}
    </div>
  );
}
