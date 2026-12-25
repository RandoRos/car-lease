import type { ReactNode } from "react";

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
  children: ReactNode;
}

export function Field({ label, htmlFor, value, hint, error, children }: FieldProps) {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700">
          {label}
        </label>
        {value != null && (
          <span className="font-bold text-blue-600">{value}</span>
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
