import { flushSync } from "react-dom";

// The longest we hold a View Transition open waiting for the new preview image
// to decode. The page is frozen on the old snapshot while we wait, so this
// stays short; a slow or failing CDN image just pops in after the fade.
export const IMAGE_WAIT_MS = 250;

/** Resolves when `p` settles or after `ms`, whichever comes first. Never rejects. */
export function settleWithin(p: Promise<unknown>, ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    p.then(
      () => {
        clearTimeout(timer);
        resolve();
      },
      () => {
        clearTimeout(timer);
        resolve();
      },
    );
  });
}

function prefersReducedMotion(): boolean {
  return (
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// Images marked with data-vt-await (the configurator preview) are given a
// short chance to decode, so the "new" snapshot shows the new car rather than
// an empty box.
function pendingImages(doc: Document): Promise<unknown> {
  const imgs = Array.from(
    doc.querySelectorAll<HTMLImageElement>("img[data-vt-await]"),
  ).filter((img) => !img.complete);
  if (imgs.length === 0) return Promise.resolve();
  return Promise.allSettled(imgs.map((img) => img.decode()));
}

/**
 * Runs a state update inside a View Transition, or directly when the API is
 * missing or the user prefers reduced motion (instant swap).
 *
 * EVENT HANDLERS ONLY: `flushSync` commits React's DOM inside the transition
 * callback so the browser's "new" snapshot is the updated UI. Calling this
 * from render or an effect makes React warn.
 */
export function withViewTransition(update: () => void): void {
  const doc = typeof document === "undefined" ? undefined : document;
  // typeof check, not `?.`: lib.dom types startViewTransition as always
  // present, but older Firefox and Safari versions don't have it.
  if (
    !doc ||
    typeof doc.startViewTransition !== "function" ||
    prefersReducedMotion()
  ) {
    update();
    return;
  }
  doc.startViewTransition(async () => {
    flushSync(update);
    await settleWithin(pendingImages(doc), IMAGE_WAIT_MS);
  });
}
