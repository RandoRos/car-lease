import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { easeOutCubic, interpolate, shouldAnimate } from "../motion.ts";
import { useReducedMotion } from "../useMediaQuery.ts";
import { cn } from "./cn.ts";

interface AnimatedNumberProps {
  value: number;
  format: (n: number) => string;
  /**
   * Counts up only when this key changes between renders (compared item by
   * item). Pass what identifies a "discrete" change, e.g. the selected car and
   * option set. When only `value` moves (slider drag), the number snaps.
   */
  animateKey: readonly unknown[];
  durationMs?: number;
  className?: string;
}

// An animation in flight toward `target`. Null when resting on `value`.
interface Frame {
  target: number;
  shown: number;
}

export function AnimatedNumber({
  value,
  format,
  animateKey,
  durationMs = 300,
  className,
}: AnimatedNumberProps) {
  const reduced = useReducedMotion();
  const [frame, setFrame] = useState<Frame | null>(null);
  const lastKey = useRef(animateKey);
  const lastValue = useRef(value);
  const shownRef = useRef(value);
  const raf = useRef(0);

  // If value moved away from the animation's target (a slider drag during a
  // count-up), render the new value right away; the effect below then stops
  // the loop. Keeps the render pure and the slider readout lag-free.
  const shown = frame && frame.target === value ? frame.shown : value;

  // Layout effect: when an animation starts, the "from" frame replaces the
  // freshly rendered target before paint, so the final figure never flashes.
  // No deps on purpose: animateKey is a fresh array each render and is
  // compared by content, and per-frame re-renders exit at the first check.
  useLayoutEffect(() => {
    const animate = shouldAnimate(lastKey.current, animateKey, reduced);
    const valueChanged = !Object.is(lastValue.current, value);
    lastKey.current = animateKey;
    lastValue.current = value;
    if (!valueChanged) return;

    cancelAnimationFrame(raf.current);
    const from = shownRef.current;
    if (!animate) {
      shownRef.current = value;
      setFrame(null);
      return;
    }
    const to = value;
    // Clock starts at the first frame, not here: inside a View Transition the
    // browser pauses rendering (and rAF) while it waits for the new preview
    // image, and a start time taken now would spend the count-up in that pause.
    let start = -1;
    const tick = (now: number) => {
      if (start < 0) start = now;
      const t = Math.min(1, (now - start) / durationMs);
      const n = interpolate(from, to, easeOutCubic(t));
      shownRef.current = n;
      if (t >= 1) {
        setFrame(null);
        return;
      }
      setFrame({ target: to, shown: n });
      raf.current = requestAnimationFrame(tick);
    };
    setFrame({ target: to, shown: from });
    raf.current = requestAnimationFrame(tick);
  });

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // tabular-nums keeps every digit the same width, so the line doesn't
  // jitter while the figure counts.
  return <span className={cn("tabular-nums", className)}>{format(shown)}</span>;
}
