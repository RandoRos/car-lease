import { it, expect } from "vitest";
// Deliberately failing: proves the CI `verify` check goes red (#44). Never merge.
it("ci probe fails on purpose", () => { expect(1).toBe(2); });
