import { useId, useState } from "react";
import {
  baselineFieldLabel,
  baselineFields,
  isDefaultBaseline,
  parseAmount,
  type BaselineFieldMeta,
} from "../domain/baseline.ts";
import { defaultCurrentCar } from "../domain/currentCar.ts";
import { formatEUR } from "../domain/format.ts";
import { useDispatch, useStore } from "../store/store.tsx";
import { Button } from "./ui/Button.tsx";
import { Field } from "./ui/Field.tsx";
import { cn } from "./ui/cn.ts";

// Collapsed editor for the current-car baseline inside the TCO "Current" card.
// Native <details> keeps it keyboard-accessible with no open/closed state.
export function BaselineForm() {
  const { state, dispatch } = useStore();
  const isDefault = isDefaultBaseline(state.currentCar, defaultCurrentCar);
  return (
    <details className="pt-2 border-t border-gray-200">
      <summary className="cursor-pointer select-none text-xs font-semibold text-blue-600 hover:text-blue-700">
        Muuda baseline (edit current car)
      </summary>
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2 gap-3">
        {baselineFields.map((f) => (
          <BaselineInput key={f.key} field={f} stored={state.currentCar[f.key]} />
        ))}
      </div>
      <div className="mt-3 flex justify-end">
        <Button
          variant="outline"
          disabled={isDefault}
          onClick={() => dispatch({ type: "resetBaseline" })}
        >
          Taasta vaikeväärtused (reset)
        </Button>
      </div>
    </details>
  );
}

function BaselineInput({
  field,
  stored,
}: {
  field: BaselineFieldMeta;
  stored: number;
}) {
  const dispatch = useDispatch();
  const id = useId();
  // Raw text while the user is typing; null shows the stored value. Keeping
  // the draft lets "57," or "-" sit in the box mid-edit without being stored.
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft != null && parseAmount(draft) == null;
  return (
    <Field
      label={baselineFieldLabel(field)}
      htmlFor={id}
      value={formatEUR(stored)}
      error={invalid ? "Sisesta number ≥ 0" : undefined}
    >
      <input
        id={id}
        type="text"
        // text + inputMode, not type="number": number inputs drop comma
        // decimals in some locales and would bypass parseAmount.
        inputMode="decimal"
        autoComplete="off"
        value={draft ?? String(stored)}
        aria-invalid={invalid || undefined}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          const n = parseAmount(text);
          if (n != null) dispatch({ type: "setBaselineField", key: field.key, value: n });
        }}
        onBlur={() => setDraft(null)}
        className={cn(
          "block w-full px-3 py-2 text-sm text-gray-900 border rounded-lg bg-white focus:ring-blue-500 focus:border-blue-500 transition-colors",
          invalid ? "border-red-400" : "border-gray-300",
        )}
      />
    </Field>
  );
}
