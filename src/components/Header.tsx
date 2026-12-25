import { useTransitionDispatch } from "../store/store.tsx";
import { Button } from "./ui/Button.tsx";

export function Header() {
  const dispatch = useTransitionDispatch();
  return (
    <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Vehicle Configurator &amp; Lease Calculator
        </h1>
        <div className="mt-1 flex flex-col md:flex-row md:flex-wrap md:items-baseline gap-x-3 gap-y-1">
          <p className="text-gray-500 text-sm">
            Select your model, customize options, and instantly calculate your
            estimated monthly lease.
          </p>
          <p className="text-xs text-gray-400">
            Shortcuts:{" "}
            <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded font-mono text-[11px]">1</kbd>
            /
            <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded font-mono text-[11px]">2</kbd>
            /
            <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded font-mono text-[11px]">3</kbd>{" "}
            preset ·{" "}
            <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-200 rounded font-mono text-[11px]">R</kbd>{" "}
            reset
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        onClick={() => dispatch({ type: "reset" })}
        title="Reset configuration to defaults (shortcut: R)"
        className="shrink-0"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 4v6h6M20 20v-6h-6M20 8a8 8 0 00-14.9-2M4 16a8 8 0 0014.9 2"
          />
        </svg>
        Reset
      </Button>
    </header>
  );
}
