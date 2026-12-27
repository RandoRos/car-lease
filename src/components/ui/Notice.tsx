import { cn } from "./cn.ts";
import { Button } from "./Button.tsx";
// A sentence-length message with an optional dismiss button: the option-swap
// notice (#36). Badge is for short pill labels, so it doesn't fit a sentence.
//
// The live region (role="status") stays mounted while the message is empty:
// screen readers announce changes to a region that already exists, and may
// miss one that is inserted together with its text.
export type NoticeTone = "amber" | "blue";
const TONES: Record<NoticeTone, string> = {
  amber: "bg-amber-50 border-amber-200 text-amber-900",
  blue: "bg-blue-50 border-blue-200 text-blue-900",
};
interface NoticeProps {
  /** null or "": nothing shown, region kept for the next message. */
  message: string | null;
  tone?: NoticeTone;
  onDismiss?: () => void;
  /** Accessible name of the dismiss button. */
  dismissLabel?: string;
  className?: string;
}
export function Notice({
  message,
  tone = "amber",
  onDismiss,
  dismissLabel = "Sulge teade",
  className,
}: NoticeProps) {
  const shown = !!message;
  return (
    <div
      className={cn(
        shown && "flex items-start gap-2 px-3 py-2 border rounded-lg text-sm",
        shown && TONES[tone],
        className,
      )}
    >
      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={shown ? "flex-1 leading-snug" : "sr-only"}
      >
        {message || ""}
      </p>
      {shown && onDismiss && (
        <Button
          aria-label={dismissLabel}
          title={dismissLabel}
          onClick={onDismiss}
          className="px-2 py-0.5 leading-none"
        >
          ×
        </Button>
      )}
    </div>
  );
}
