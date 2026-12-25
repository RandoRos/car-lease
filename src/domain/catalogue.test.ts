import { describe, expect, it } from "vitest";
import { activeCars, cars } from "./cars.ts";
import {
  pinnedCarOrder,
  pinnedOptions,
} from "./catalogue/__fixtures__/optionIds.ts";

describe("pinned catalogue order and option ids", () => {
  // Inserted cars are fine; the pinned ones must keep their relative order.
  it("keeps the pinned cars in the same relative order", () => {
    const pinned = new Set(pinnedCarOrder);
    expect(cars.map((c) => c.id).filter((id) => pinned.has(id))).toEqual(
      pinnedCarOrder,
    );
  });

  it("keeps x3_m50 as the default (first active) car", () => {
    expect(activeCars[0].id).toBe("x3_m50");
  });

  // Appended options are fine; every pinned id must still name the same option.
  it("keeps every pinned option id pointing at the same option name", () => {
    const nameById = new Map(
      cars.flatMap((c) => (c.options ?? []).map((o) => [o.id, o.name])),
    );
    expect(
      pinnedOptions.map(({ id }) => ({ id, name: nameById.get(id) })),
    ).toEqual(pinnedOptions);
  });
});
