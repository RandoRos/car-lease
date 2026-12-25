import { describe, expect, it } from "vitest";
import {
  easeOutCubic,
  interpolate,
  shouldAnimate,
  tiltFromPointer,
} from "./motion.ts";

const rect = { left: 100, top: 50, width: 400, height: 200 };

describe("tiltFromPointer", () => {
  it("is flat at the centre", () => {
    expect(tiltFromPointer(300, 150, rect, 4)).toEqual({ rx: 0, ry: 0 });
  });

  it("never returns negative zero", () => {
    const t = tiltFromPointer(300, 150, rect, 4);
    expect(Object.is(t.rx, -0)).toBe(false);
    expect(Object.is(t.ry, -0)).toBe(false);
  });

  it("turns the surface toward each corner with ±maxDeg", () => {
    // Top-left: top and left edges recede → rx +, ry −.
    expect(tiltFromPointer(100, 50, rect, 4)).toEqual({ rx: 4, ry: -4 });
    // Top-right.
    expect(tiltFromPointer(500, 50, rect, 4)).toEqual({ rx: 4, ry: 4 });
    // Bottom-left.
    expect(tiltFromPointer(100, 250, rect, 4)).toEqual({ rx: -4, ry: -4 });
    // Bottom-right.
    expect(tiltFromPointer(500, 250, rect, 4)).toEqual({ rx: -4, ry: 4 });
  });

  it("scales linearly between centre and edge", () => {
    // Halfway from centre to the right edge, vertically centred.
    expect(tiltFromPointer(400, 150, rect, 4)).toEqual({ rx: 0, ry: 2 });
  });

  it("clamps a pointer outside the rect to ±maxDeg", () => {
    expect(tiltFromPointer(-1000, 5000, rect, 4)).toEqual({ rx: -4, ry: -4 });
    expect(tiltFromPointer(9999, -9999, rect, 4)).toEqual({ rx: 4, ry: 4 });
  });

  it("returns no tilt for a zero-size rect instead of NaN", () => {
    const zero = { left: 0, top: 0, width: 0, height: 0 };
    expect(tiltFromPointer(10, 10, zero, 4)).toEqual({ rx: 0, ry: 0 });
    expect(tiltFromPointer(10, 10, { ...rect, height: 0 }, 4)).toEqual({
      rx: 0,
      ry: 0,
    });
  });
});

describe("easeOutCubic", () => {
  it("starts at 0 and ends at exactly 1", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
  });

  it("is monotonic and front-loaded", () => {
    let prev = -Infinity;
    for (let i = 0; i <= 100; i++) {
      const v = easeOutCubic(i / 100);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 10);
  });

  it("clamps t outside [0, 1]", () => {
    expect(easeOutCubic(-0.5)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
  });
});

describe("interpolate", () => {
  it("returns from at t ≤ 0", () => {
    expect(interpolate(100, 200, 0)).toBe(100);
    expect(interpolate(100, 200, -1)).toBe(100);
  });

  it("returns exactly `to` at t ≥ 1, with no float artefact", () => {
    // 0.1 + (0.3 - 0.1) * 1 would be 0.30000000000000004.
    expect(interpolate(0.1, 0.3, 1)).toBe(0.3);
    expect(interpolate(649.99, 712.41, 1.5)).toBe(712.41);
  });

  it("blends the midpoint, for rising and falling values", () => {
    expect(interpolate(100, 200, 0.5)).toBe(150);
    expect(interpolate(900, 500, 0.25)).toBe(800);
  });
});

describe("shouldAnimate", () => {
  const ids = new Set(["a#0"]);

  it("animates when the key changes", () => {
    expect(shouldAnimate(["car1", ids], ["car2", ids], false)).toBe(true);
    expect(shouldAnimate(["car1", ids], ["car1", new Set(ids)], false)).toBe(
      true,
    );
  });

  it("snaps when only the value moved (same key contents)", () => {
    // A fresh array with the same items, as a component passes each render.
    expect(shouldAnimate(["car1", ids], ["car1", ids], false)).toBe(false);
  });

  it("never animates under reduced motion", () => {
    expect(shouldAnimate(["car1", ids], ["car2", ids], true)).toBe(false);
  });

  it("treats a different key length as a change", () => {
    expect(shouldAnimate(["car1"], ["car1", ids], false)).toBe(true);
  });
});
