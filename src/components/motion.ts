// Pure motion math for the preview tilt and AnimatedNumber. React- and
// DOM-free so it can be unit-tested in Vitest's node environment. Kept out of
// src/domain/ because that folder is lease/tax business logic.

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Tilt {
  /** rotateX in degrees. Positive tips the top edge away from the viewer. */
  rx: number;
  /** rotateY in degrees. Positive tips the right edge away from the viewer. */
  ry: number;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// `|| 0` turns -0 into 0 so callers (and CSS strings) never see "-0deg".
const noNegZero = (n: number) => n || 0;

/**
 * Maps a pointer position over `rect` to a tilt that turns the surface toward
 * the pointer: the edge under the pointer recedes. Centre → {0,0}, edges →
 * ±maxDeg. Positions outside the rect are clamped, and a zero-size rect (an
 * element that is not laid out yet) gives no tilt instead of NaN.
 */
export function tiltFromPointer(
  x: number,
  y: number,
  rect: RectLike,
  maxDeg: number,
): Tilt {
  if (!(rect.width > 0) || !(rect.height > 0)) return { rx: 0, ry: 0 };
  const nx = clamp((x - rect.left) / rect.width - 0.5, -0.5, 0.5);
  const ny = clamp((y - rect.top) / rect.height - 0.5, -0.5, 0.5);
  return {
    rx: noNegZero(-ny * 2 * maxDeg),
    ry: noNegZero(nx * 2 * maxDeg),
  };
}

/** Fast start, gentle landing. f(0) = 0, f(1) = 1. */
export function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Linear blend from `from` to `to`. t ≥ 1 returns `to` exactly, so the last
 * animation frame never shows a floating-point artefact like 649.9999.
 */
export function interpolate(from: number, to: number, t: number): number {
  if (t <= 0) return from;
  if (t >= 1) return to;
  return from + (to - from) * t;
}

function sameKey(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}

/**
 * AnimatedNumber counts up only when its key changed (car/options), never
 * when only the value moved (slider drags), and never under reduced motion.
 * Keys are compared item by item, so callers can pass a fresh array literal.
 */
export function shouldAnimate(
  prevKey: readonly unknown[],
  nextKey: readonly unknown[],
  reducedMotion: boolean,
): boolean {
  return !reducedMotion && !sameKey(prevKey, nextKey);
}
