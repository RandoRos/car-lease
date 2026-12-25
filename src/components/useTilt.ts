import { useEffect, type RefObject } from "react";
import { tiltFromPointer } from "./motion.ts";
import { useFinePointer, useReducedMotion } from "./useMediaQuery.ts";

/**
 * Tilts the element's `.tilt-stage` child toward the pointer by writing
 * --rx / --ry (deg) and --sx (px, floor-shadow shift) on `ref`.
 *
 * Writes CSS variables directly instead of setting state, so pointer moves
 * never re-render React. Listeners are passive and never capture the
 * pointer, so they can't interfere with the lease sliders. Off under reduced
 * motion, without a fine hover pointer, and for pen/touch events on hybrid
 * devices (pointerType check).
 */
export function useTilt(ref: RefObject<HTMLElement | null>, maxDeg = 4): void {
  const reduced = useReducedMotion();
  const finePointer = useFinePointer();
  const enabled = finePointer && !reduced;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let frame = 0;
    let last: { x: number; y: number } | null = null;

    const write = (rx: number, ry: number) => {
      el.style.setProperty("--rx", rx + "deg");
      el.style.setProperty("--ry", ry + "deg");
      el.style.setProperty("--sx", -ry * 2 + "px");
    };
    const apply = () => {
      frame = 0;
      if (!last) return;
      const { rx, ry } = tiltFromPointer(
        last.x,
        last.y,
        el.getBoundingClientRect(),
        maxDeg,
      );
      write(rx, ry);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      last = { x: e.clientX, y: e.clientY };
      // One layout read + style write per frame, however fast the mouse moves.
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      write(0, 0);
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      onLeave();
    };
  }, [ref, enabled, maxDeg]);
}
