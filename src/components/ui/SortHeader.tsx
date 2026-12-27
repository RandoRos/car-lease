import { cn } from "./cn.ts";

type SortDir = "ascending" | "descending";

interface SortHeaderProps {
  label: string;
  active: boolean;
  dir: SortDir;
  onSort: () => void;
  align?: "left" | "right";
  className?: string;
}

// A sortable column header: aria-sort on the <th> (only on the active
// column, as the ARIA pattern asks) and a real <button> inside it, so the
// header is keyboard operable and its name stays the label.
export function SortHeader({
  label,
  active,
  dir,
  onSort,
  align = "right",
  className,
}: SortHeaderProps) {
  return (
    <th
      scope="col"
      aria-sort={active ? dir : undefined}
      className={cn(
        "py-2 px-3 font-semibold whitespace-nowrap",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
    >
      <button
        type="button"
        onClick={onSort}
        className={cn(
          "inline-flex items-center gap-1 uppercase tracking-wider rounded hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
          active && "text-gray-700",
        )}
      >
        {label}
        <span aria-hidden="true" className={cn("text-[10px]", !active && "opacity-30")}>
          {active && dir === "descending" ? "▼" : "▲"}
        </span>
      </button>
    </th>
  );
}
