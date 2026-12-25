// Minimal className joiner — filters falsy values and joins with a space.
// Keeps the app dependency-free (no clsx/tailwind-merge); order-based
// overrides are fine for our usage since we don't merge conflicting Tailwind
// utilities at runtime.
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
