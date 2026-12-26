import { describe, expect, it } from "vitest";
import {
  checkImageResponse,
  detectImageType,
  imageDirOf,
  isLocalImagePathFor,
  localImagePath,
  mismatchHint,
  planDownloads,
} from "./imageFiles.ts";
import type { Car } from "./types.ts";

const bytes = (...parts: (number[] | string)[]) =>
  new Uint8Array(
    parts.flatMap((p) =>
      typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p,
    ),
  );

const JPEG = bytes([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const PNG = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const WEBP = bytes("RIFF", [0x24, 0, 0, 0], "WEBPVP8 ");
// ftyp box of 32 bytes: major "avif", minor 0, compatible avif/mif1/miaf/MA1B.
const AVIF = bytes([0, 0, 0, 32], "ftypavif", [0, 0, 0, 0], "avifmif1miafMA1B");
// Major brand "mif1", AVIF only listed as a compatible brand.
const AVIF_COMPAT = bytes([0, 0, 0, 24], "ftypmif1", [0, 0, 0, 0], "mif1avif");
// HEIC shares the ftyp container but isn't AVIF.
const HEIC = bytes([0, 0, 0, 24], "ftypheic", [0, 0, 0, 0], "mif1heic");
const HTML = bytes("<!DOCTYPE html><html>");

describe("detectImageType", () => {
  it("maps each magic signature to its extension", () => {
    expect(detectImageType(JPEG)).toBe("jpg");
    expect(detectImageType(PNG)).toBe("png");
    expect(detectImageType(WEBP)).toBe("webp");
    expect(detectImageType(AVIF)).toBe("avif");
    expect(detectImageType(AVIF_COMPAT)).toBe("avif");
  });

  it("rejects HTML, empty, truncated and non-AVIF ISO-BMFF bodies", () => {
    expect(detectImageType(HTML)).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
    expect(detectImageType(JPEG.subarray(0, 2))).toBeNull();
    expect(detectImageType(PNG.subarray(0, 7))).toBeNull();
    expect(detectImageType(WEBP.subarray(0, 11))).toBeNull();
    expect(detectImageType(HEIC)).toBeNull();
  });
});

describe("checkImageResponse", () => {
  it("accepts an image whose content-type matches the bytes", () => {
    expect(checkImageResponse(JPEG, "image/jpeg")).toEqual({
      ok: true,
      ext: "jpg",
    });
    expect(checkImageResponse(AVIF, "image/avif; charset=binary")).toEqual({
      ok: true,
      ext: "avif",
    });
  });

  it("lets the bytes win over a conflicting content-type, with a note", () => {
    expect(checkImageResponse(PNG, "image/webp")).toEqual({
      ok: true,
      ext: "png",
      note: "content-type image/webp but bytes are png",
    });
  });

  it("fails an HTML error page served with 200, an empty body and SVG", () => {
    expect(checkImageResponse(HTML, "text/html; charset=utf-8")).toEqual({
      ok: false,
      reason: "not an image (text/html)",
    });
    expect(checkImageResponse(JPEG, null)).toEqual({
      ok: false,
      reason: "not an image (no content-type)",
    });
    expect(checkImageResponse(new Uint8Array(), "image/jpeg")).toEqual({
      ok: false,
      reason: "empty body",
    });
    expect(checkImageResponse(bytes("<svg>"), "image/svg+xml")).toEqual({
      ok: false,
      reason: "unknown format (image/svg+xml)",
    });
  });
});

describe("localImagePath / isLocalImagePathFor", () => {
  it("builds /images/cars/<carId>/<preset>.<ext>", () => {
    expect(localImagePath("x3_m50", "full", "webp")).toBe(
      "/images/cars/x3_m50/full.webp",
    );
  });

  it("matches only the car's own preset with a supported extension", () => {
    expect(isLocalImagePathFor("/images/cars/a/full.avif", "a", "full")).toBe(
      true,
    );
    expect(isLocalImagePathFor("/images/cars/b/full.avif", "a", "full")).toBe(
      false,
    );
    expect(
      isLocalImagePathFor("/images/cars/a/required.avif", "a", "full"),
    ).toBe(false);
    expect(isLocalImagePathFor("/images/cars/a/full.gif", "a", "full")).toBe(
      false,
    );
  });
});

type PlanCar = Pick<
  Car,
  "id" | "disabled" | "imageSources" | "images" | "imageDir"
>;

const car = (id: string, patch: Partial<PlanCar> = {}): PlanCar => ({
  id,
  imageSources: {
    required: `https://cdn.example/${id}/r`,
    full: `https://cdn.example/${id}/f`,
  },
  images: {
    required: `/images/cars/${id}/required.webp`,
    full: `/images/cars/${id}/full.webp`,
  },
  ...patch,
});

const keys = (jobs: { carId: string; preset: string }[]) =>
  jobs.map((j) => `${j.carId}/${j.preset}`);

describe("planDownloads", () => {
  it("downloads missing presets and skips existing ones", () => {
    const plan = planDownloads(
      [car("a")],
      new Set(["/images/cars/a/required.webp"]),
    );
    expect(keys(plan.download)).toEqual(["a/full"]);
    expect(keys(plan.skip)).toEqual(["a/required"]);
    expect(plan.skip[0].existingPath).toBe("/images/cars/a/required.webp");
    expect(plan.download[0]).toEqual({
      carId: "a",
      dir: "a",
      preset: "full",
      url: "https://cdn.example/a/f",
      expectedPath: "/images/cars/a/full.webp",
    });
  });

  it("--force downloads everything, remembering the file it replaces", () => {
    const plan = planDownloads(
      [car("a")],
      new Set(["/images/cars/a/required.webp", "/images/cars/a/full.webp"]),
      { force: true },
    );
    expect(keys(plan.download)).toEqual(["a/required", "a/full"]);
    expect(plan.skip).toEqual([]);
    expect(plan.download.map((j) => j.existingPath)).toEqual([
      "/images/cars/a/required.webp",
      "/images/cars/a/full.webp",
    ]);
  });

  it("counts an existing file with another extension as present", () => {
    const plan = planDownloads(
      [car("a")],
      new Set(["/images/cars/a/required.png", "/images/cars/a/full.avif"]),
    );
    expect(plan.download).toEqual([]);
    expect(plan.skip.map((j) => j.existingPath)).toEqual([
      "/images/cars/a/required.png",
      "/images/cars/a/full.avif",
    ]);
  });

  it("ignores cars without imageSources and other cars' files", () => {
    const plan = planDownloads(
      [car("a", { imageSources: undefined }), car("b")],
      new Set(["/images/cars/a/required.webp"]),
    );
    expect(keys(plan.download)).toEqual(["b/required", "b/full"]);
  });

  it("never fetches disabled cars, but lists them", () => {
    const plan = planDownloads(
      [car("a", { disabled: true, images: undefined }), car("b")],
      new Set(),
    );
    expect(keys(plan.download)).toEqual(["b/required", "b/full"]);
    expect(plan.disabledCarIds).toEqual(["a"]);
  });

  // Two variants inheriting the model's images (expandModel sets imageDir).
  const shared = (id: string, patch: Partial<PlanCar> = {}): PlanCar => ({
    ...car("m"),
    id,
    imageDir: "m",
    ...patch,
  });

  it("plans one job per preset for an image the variants share", () => {
    const plan = planDownloads([shared("v1"), shared("v2")], new Set());
    expect(keys(plan.download)).toEqual(["v1/required", "v1/full"]);
    expect(plan.download.map((j) => j.dir)).toEqual(["m", "m"]);
    expect(plan.download[0].url).toBe("https://cdn.example/m/r");
  });

  it("looks for an existing shared image in the model folder", () => {
    const plan = planDownloads(
      [shared("v1")],
      new Set(["/images/cars/m/required.webp", "/images/cars/v1/full.webp"]),
    );
    expect(keys(plan.skip)).toEqual(["v1/required"]);
    expect(keys(plan.download)).toEqual(["v1/full"]);
  });

  it("fetches a shared image when any variant using it is active", () => {
    const plan = planDownloads(
      [shared("v1", { disabled: true }), shared("v2")],
      new Set(),
    );
    expect(keys(plan.download)).toEqual(["v2/required", "v2/full"]);
    expect(plan.disabledCarIds).toEqual([]);
    const off = planDownloads(
      [shared("v1", { disabled: true }), shared("v2", { disabled: true })],
      new Set(),
    );
    expect(off.download).toEqual([]);
    expect(off.disabledCarIds).toEqual(["v1", "v2"]);
  });
});

describe("imageDirOf", () => {
  it("is the car id unless the images come from the model", () => {
    expect(imageDirOf({ id: "a" })).toBe("a");
    expect(imageDirOf({ id: "a", imageDir: "m" })).toBe("m");
  });
});

describe("mismatchHint", () => {
  const job = {
    carId: "a",
    dir: "a",
    preset: "full" as const,
    url: "https://cdn.example/a/f",
  };

  it("is null when images[preset] already points at the file", () => {
    expect(
      mismatchHint(
        { ...job, expectedPath: "/images/cars/a/full.webp" },
        "/images/cars/a/full.webp",
      ),
    ).toBeNull();
  });

  it("names the value to set when it differs or is unset", () => {
    expect(
      mismatchHint(
        { ...job, expectedPath: "/images/cars/a/full.webp" },
        "/images/cars/a/full.avif",
      ),
    ).toBe(
      'set images.full to "/images/cars/a/full.avif" (currently "/images/cars/a/full.webp")',
    );
    expect(mismatchHint(job, "/images/cars/a/full.avif")).toBe(
      'set images.full to "/images/cars/a/full.avif" (currently unset)',
    );
  });
});
