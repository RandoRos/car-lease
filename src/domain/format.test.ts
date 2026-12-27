import { describe, expect, it } from "vitest";
import { formatPercent } from "./format.ts";

describe("formatPercent", () => {
  it("uses the Estonian decimal comma, 2 decimals and a non-breaking space", () => {
    expect(formatPercent(3.9)).toBe("3,90\u00a0%");
    expect(formatPercent(4)).toBe("4,00\u00a0%");
    // 1.39 + 2.51 in floating point is 3.8999999999999995.
    expect(formatPercent(1.39 + 2.51)).toBe("3,90\u00a0%");
  });
});
