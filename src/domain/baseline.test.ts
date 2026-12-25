import { describe, expect, it } from "vitest";
import {
  BASELINE_STORAGE_KEY,
  BASELINE_VERSION,
  baselineFieldLabel,
  baselineFields,
  isDefaultBaseline,
  isValidAmount,
  parseAmount,
  parseStoredBaseline,
  serializeBaseline,
} from "./baseline.ts";
import { defaultCurrentCar } from "./currentCar.ts";
import type { CurrentCar } from "./types.ts";

const defaults: CurrentCar = defaultCurrentCar;

describe("parseAmount", () => {
  it.each([
    ["618", 618],
    ["57,1", 57.1],
    [" 149.52 ", 149.52],
    ["0", 0],
    ["0,5", 0.5],
    ["1000000000", 1_000_000_000], // no per-field maximum
  ])("accepts %j", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each([
    "",
    "   ",
    "-5",
    "+5",
    "abc",
    "1e3",
    "Infinity",
    "NaN",
    "0x10",
    "12,",
    ",5",
    "1.2.3",
    "1,2,3",
    "1 000",
    "5€",
    "9".repeat(400), // digits only, but overflows to Infinity
  ])("rejects %j", (input) => {
    expect(parseAmount(input)).toBeNull();
  });
});

describe("isValidAmount", () => {
  it("accepts finite numbers ≥ 0 only", () => {
    expect(isValidAmount(0)).toBe(true);
    expect(isValidAmount(57.1)).toBe(true);
    expect(isValidAmount(-0.01)).toBe(false);
    expect(isValidAmount(Number.NaN)).toBe(false);
    expect(isValidAmount(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isValidAmount("5")).toBe(false);
    expect(isValidAmount(null)).toBe(false);
  });
});

describe("baselineFields", () => {
  it("covers every CurrentCar field except label, once", () => {
    const keys = baselineFields.map((f) => f.key).sort();
    const expected = Object.keys(defaults)
      .filter((k) => k !== "label")
      .sort();
    expect(keys).toEqual(expected);
  });

  it("labels the insurance and tax units correctly", () => {
    const unit = Object.fromEntries(baselineFields.map((f) => [f.key, f.unit]));
    expect(unit).toEqual({
      monthlyPayment: "mo",
      annualTax: "yr",
      mtpl: "yr", // Liikluskindlustus is ANNUAL €
      kasko: "mo", // kasko is MONTHLY €
      fuelPerMonth: "mo",
      maintenancePerMonth: "mo",
      otherPerMonth: "mo",
    });
  });

  it("shows the unit in every label", () => {
    for (const f of baselineFields) {
      expect(baselineFieldLabel(f)).toContain(`(€/${f.unit})`);
    }
    const kasko = baselineFields.find((f) => f.key === "kasko")!;
    expect(baselineFieldLabel(kasko)).toBe("Kasko (€/mo)");
  });
});

describe("parseStoredBaseline", () => {
  const blob = (currentCar: unknown, v: unknown = BASELINE_VERSION) =>
    JSON.stringify({ v, currentCar });

  it("uses the storage key shared with the other carlease: entries", () => {
    expect(BASELINE_STORAGE_KEY).toBe("carlease:currentCar");
  });

  it.each([
    ["missing", null],
    ["invalid JSON", "{not json"],
    ["a non-object", "42"],
    ["an array", "[]"],
    ["JSON null", "null"],
    ["v: 0", blob({ monthlyPayment: 1 }, 0)],
    ["v: 2 (newer build)", blob({ monthlyPayment: 1 }, 2)],
    ["no version", JSON.stringify({ currentCar: { monthlyPayment: 1 } })],
    ["a non-object currentCar", blob("nope")],
  ])("returns the defaults when %s", (_, raw) => {
    expect(parseStoredBaseline(raw, defaults)).toEqual(defaults);
  });

  it("merges a partial blob with the defaults", () => {
    const got = parseStoredBaseline(blob({ monthlyPayment: 500, kasko: 40 }), defaults);
    expect(got).toEqual({ ...defaults, monthlyPayment: 500, kasko: 40 });
  });

  it("falls back per field for negative, string or non-finite values", () => {
    const raw = blob({ monthlyPayment: -1, annualTax: "300", mtpl: null, kasko: 12 });
    const got = parseStoredBaseline(raw, defaults);
    expect(got).toEqual({ ...defaults, kasko: 12 });
  });

  it("drops unknown keys and never takes label from storage", () => {
    const raw = blob({ label: "Hacked", evil: 1, fuelPerMonth: 90 });
    const got = parseStoredBaseline(raw, defaults);
    expect(got).toEqual({ ...defaults, fuelPerMonth: 90 });
    expect(got).not.toHaveProperty("evil");
  });

  it("returns a copy, not the defaults object", () => {
    expect(parseStoredBaseline(null, defaults)).not.toBe(defaults);
  });
});

describe("serializeBaseline", () => {
  const edited: CurrentCar = {
    ...defaults,
    monthlyPayment: 499.9,
    mtpl: 200,
    kasko: 0,
    otherPerMonth: 15,
  };

  it("writes the v1 shape without the label", () => {
    const parsed = JSON.parse(serializeBaseline(edited));
    expect(parsed.v).toBe(1);
    expect(parsed.currentCar).not.toHaveProperty("label");
    expect(parsed.currentCar).toEqual({
      monthlyPayment: 499.9,
      annualTax: defaults.annualTax,
      mtpl: 200,
      kasko: 0,
      fuelPerMonth: defaults.fuelPerMonth,
      maintenancePerMonth: defaults.maintenancePerMonth,
      otherPerMonth: 15,
    });
  });

  it("round-trips through parseStoredBaseline", () => {
    expect(parseStoredBaseline(serializeBaseline(edited), defaults)).toEqual(edited);
  });
});

describe("isDefaultBaseline", () => {
  it("is true for the defaults and an equal copy", () => {
    expect(isDefaultBaseline(defaults, defaults)).toBe(true);
    expect(isDefaultBaseline({ ...defaults }, defaults)).toBe(true);
  });

  it("is false once any numeric field differs", () => {
    for (const { key } of baselineFields) {
      expect(isDefaultBaseline({ ...defaults, [key]: defaults[key] + 1 }, defaults)).toBe(
        false,
      );
    }
  });
});
