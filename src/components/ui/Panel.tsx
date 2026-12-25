import { useId, useState, type ReactNode } from "react";
import { cn } from "./cn.ts";

// The white section card and its heading (optional numbered step badge, title,
// right-hand `actions` slot). One place for the section padding and heading
// scale, so the compact spacing doesn't drift between sections.
const CARD = "bg-white p-4 rounded-2xl shadow-sm border border-gray-200";
const HEAD = "flex flex-wrap items-center justify-between gap-x-3 gap-y-2";
const TITLE = "text-lg font-semibold text-gray-800";

function StepBadge({ step }: { step: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="bg-blue-600 text-white rounded-full w-7 h-7 text-sm flex items-center justify-center font-bold mr-2.5 shrink-0"
    >
      {step}
    </span>
  );
}

interface PanelProps {
  title: ReactNode;
  /** Numbered step badge before the title (1/2/3 in the configurator). */
  step?: ReactNode;
  /** Right side of the heading row (preset pills, compare toggles). */
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, step, actions, className, children }: PanelProps) {
  return (
    <section className={cn(CARD, className)}>
      <div className={cn(HEAD, "mb-3")}>
        <div className="flex items-center min-w-0">
          {step != null && <StepBadge step={step} />}
          <h2 className={TITLE}>{title}</h2>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

interface CollapsiblePanelProps {
  title: string;
  /** Shown in the heading row whether open or closed, so the key figure of a
   *  collapsed section stays visible. Not part of the toggle's name. */
  summary?: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}

// Disclosure pattern: an <h2> wrapping a real <button> with aria-expanded /
// aria-controls. Chosen over <details> so the heading keeps its role (a
// <summary> is a button, which flattens a heading inside it) and the summary
// figures stay out of the button's accessible name. The body is hidden, not
// unmounted, so nested state (an open baseline <details>, a half-typed
// field) survives collapsing.
export function CollapsiblePanel({
  title,
  summary,
  defaultOpen = false,
  className,
  children,
}: CollapsiblePanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  return (
    <section className={cn(CARD, className)}>
      <div className={HEAD}>
        <h2 className={TITLE}>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen(!open)}
            className="inline-flex items-center gap-2 rounded-md hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <svg
              aria-hidden="true"
              className={cn(
                "w-4 h-4 shrink-0 text-gray-400 motion-safe:transition-transform",
                open && "rotate-90",
              )}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            {title}
          </button>
        </h2>
        {summary}
      </div>
      <div id={bodyId} hidden={!open} className="mt-3">
        {children}
      </div>
    </section>
  );
}
