import { describe, expect, it } from "vitest";
import { activeCars } from "./cars.ts";
import { modelsFor } from "./models.ts";
import { isBrowserNoise, isLocalRequest, pickerLabels, smokeVerdict } from "./smoke.ts";

describe("pickerLabels", () => {
  it("uses the model label for multi-variant models and the car name otherwise", () => {
    const models = modelsFor(activeCars);
    const labels = pickerLabels(models);
    expect(labels).toHaveLength(models.length);
    const i3 = models.find((m) => m.variants.length > 1);
    expect(i3?.label).toBe("BMW i3");
    expect(labels).toContain("BMW i3");
    // A single-variant card shows the car name.
    const single = models.find((m) => m.variants.length === 1)!;
    expect(labels).toContain(single.variants[0].name);
  });
});

describe("isLocalRequest", () => {
  const origin = "http://127.0.0.1:54321";
  it("accepts the smoke server and inline URLs", () => {
    expect(isLocalRequest("http://127.0.0.1:54321/assets/index.js", origin)).toBe(true);
    expect(isLocalRequest("data:image/png;base64,AAAA", origin)).toBe(true);
    expect(isLocalRequest("blob:http://127.0.0.1:54321/x", origin)).toBe(true);
  });
  it("treats other hosts, ports and garbage as external", () => {
    expect(isLocalRequest("https://fonts.googleapis.com/css2?family=Inter", origin)).toBe(false);
    expect(isLocalRequest("https://data-api.ecb.europa.eu/service/data/FM", origin)).toBe(false);
    expect(isLocalRequest("http://127.0.0.1:5173/", origin)).toBe(false);
    expect(isLocalRequest("not a url", origin)).toBe(false);
  });
});

describe("isBrowserNoise", () => {
  const origin = "http://127.0.0.1:54321";
  it("ignores the automatic favicon request and extension runtime errors", () => {
    expect(isBrowserNoise({ text: "HTTP 404", url: origin + "/favicon.ico" }, origin)).toBe(true);
    expect(
      isBrowserNoise({ text: "Unchecked runtime.lastError: The message port closed", url: origin + "/" }, origin),
    ).toBe(true);
  });
  it("keeps app 404s and app errors", () => {
    expect(isBrowserNoise({ text: "HTTP 404", url: origin + "/images/cars/x/full.webp" }, origin)).toBe(false);
    expect(isBrowserNoise({ text: "TypeError: x is undefined" }, origin)).toBe(false);
  });
});

describe("smokeVerdict", () => {
  it("passes when every check passed and nothing was logged", () => {
    const v = smokeVerdict([{ width: 390, name: "load", ok: true }], [], { blocked: 2 });
    expect(v.exitCode).toBe(0);
    expect(v.lines).toEqual([
      "PASS 390 load",
      "PASS: 1/1 checks, 0 error(s), 0 warning(s), 2 blocked external request(s)",
    ]);
  });
  it("fails on a failed check, on any browser error, and on an empty run", () => {
    expect(smokeVerdict([{ width: 1440, name: "tco", ok: false, detail: "closed" }], []).exitCode).toBe(1);
    const v = smokeVerdict(
      [{ width: 390, name: "load", ok: true }],
      [{ width: 390, kind: "exception", text: "boom", url: "/assets/a.js" }],
    );
    expect(v.exitCode).toBe(1);
    expect(v.lines).toContain("FAIL 390 exception: boom (/assets/a.js)");
    expect(smokeVerdict([], []).exitCode).toBe(1);
  });
});
