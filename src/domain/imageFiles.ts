// Pure helpers behind `npm run images:fetch` (scripts/fetch-images.mjs) and
// the catalogue image rules. No Node or DOM APIs, so Vitest and tsc cover the
// logic and the script stays thin IO glue.
import type { Car, ImagePreset } from "./types.ts";

export const IMAGE_PRESETS: readonly ImagePreset[] = [
  "required",
  "recommended",
  "full",
];

export type ImageExt = "jpg" | "png" | "webp" | "avif";
export const IMAGE_EXTS: readonly ImageExt[] = ["jpg", "png", "webp", "avif"];

/** Public URL prefix of downloaded car images (public/images/cars/ on disk). */
export const CAR_IMAGE_DIR = "/images/cars";

/** Folder under /images/cars/ for a car: its own id, or the model id when
 * the images come from the model file (expandModel sets imageDir). */
export function imageDirOf(car: Pick<Car, "id" | "imageDir">): string {
  return car.imageDir ?? car.id;
}

export function localImagePath(
  dir: string,
  preset: ImagePreset,
  ext: ImageExt,
): string {
  return `${CAR_IMAGE_DIR}/${dir}/${preset}.${ext}`;
}

/** True when `path` is `/images/cars/<dir>/<preset>.<jpg|png|webp|avif>`. */
export function isLocalImagePathFor(
  path: string,
  dir: string,
  preset: ImagePreset,
): boolean {
  return IMAGE_EXTS.some((ext) => path === localImagePath(dir, preset, ext));
}

const ascii = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.subarray(from, to));
const startsWith = (bytes: Uint8Array, magic: readonly number[]) =>
  bytes.length >= magic.length && magic.every((b, i) => bytes[i] === b);

/** Image format from the file's magic bytes, or null if it isn't one we keep.
 * The URL can't be trusted for this: Mercedes serves AVIF or PNG from an
 * `iris.webp` path depending on the Accept header. */
export function detectImageType(bytes: Uint8Array): ImageExt | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return "png";
  if (
    bytes.length >= 12 &&
    ascii(bytes, 0, 4) === "RIFF" &&
    ascii(bytes, 8, 12) === "WEBP"
  )
    return "webp";
  // ISO-BMFF: [size]["ftyp"][major brand][minor version][compatible brands…].
  // AVIF may carry "avif"/"avis" as the major brand or only as a compatible one.
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === "ftyp") {
    const size =
      ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
    const end = Math.min(size, bytes.length);
    const brands = [ascii(bytes, 8, 12)];
    for (let i = 16; i + 4 <= end; i += 4) brands.push(ascii(bytes, i, i + 4));
    if (brands.some((b) => b === "avif" || b === "avis")) return "avif";
  }
  return null;
}

const MIME_EXT: Record<string, ImageExt> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export type ImageCheck =
  | { ok: true; ext: ImageExt; note?: string }
  | { ok: false; reason: string };

/** Decide whether a downloaded body is an image worth saving. CDNs answer
 * errors with HTML pages and status 200, so both the Content-Type and the
 * bytes must say "image"; the bytes pick the extension. */
export function checkImageResponse(
  bytes: Uint8Array,
  contentType: string | null,
): ImageCheck {
  const mime = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (!mime.startsWith("image/"))
    return { ok: false, reason: `not an image (${mime || "no content-type"})` };
  if (bytes.length === 0) return { ok: false, reason: "empty body" };
  const ext = detectImageType(bytes);
  if (ext === null) return { ok: false, reason: `unknown format (${mime})` };
  const claimed = MIME_EXT[mime];
  return claimed === ext
    ? { ok: true, ext }
    : { ok: true, ext, note: `content-type ${mime} but bytes are ${ext}` };
}

export interface ImageJob {
  /** The (first active) car the image belongs to. */
  carId: string;
  /** Folder under /images/cars/: the car id, or the model id for an image
   * the model's variants share. */
  dir: string;
  preset: ImagePreset;
  url: string;
  /** What the car's `images[preset]` currently says, if anything. */
  expectedPath?: string;
  /** Existing local file for this preset (any extension), if there is one. */
  existingPath?: string;
}

export interface DownloadPlan {
  download: ImageJob[];
  skip: ImageJob[];
  /** Disabled cars are never fetched (owner decision on #10). */
  disabledCarIds: string[];
}

type PlannableCar = Pick<
  Car,
  "id" | "disabled" | "imageSources" | "images" | "imageDir"
>;

/** Which presets to fetch. `existingFiles` are public paths
 * ("/images/cars/x3_m50/full.webp"). A preset with a file in any extension
 * counts as present, so a format change at the CDN doesn't cause re-downloads.
 * Variants sharing a model image (one imageDir) give one job, fetched when
 * any of them is active. */
export function planDownloads(
  cars: readonly PlannableCar[],
  existingFiles: ReadonlySet<string>,
  { force = false }: { force?: boolean } = {},
): DownloadPlan {
  const plan: DownloadPlan = { download: [], skip: [], disabledCarIds: [] };
  const activeDirs = new Set(
    cars.filter((c) => !c.disabled).map((c) => imageDirOf(c)),
  );
  const planned = new Set<string>();
  for (const car of cars) {
    const dir = imageDirOf(car);
    if (car.disabled) {
      const hasSources =
        !!car.imageSources && Object.keys(car.imageSources).length > 0;
      if (hasSources && !activeDirs.has(dir)) plan.disabledCarIds.push(car.id);
      continue;
    }
    for (const preset of IMAGE_PRESETS) {
      const url = car.imageSources?.[preset];
      if (!url || planned.has(dir + "/" + preset)) continue;
      planned.add(dir + "/" + preset);
      const existingPath = IMAGE_EXTS.map((ext) =>
        localImagePath(dir, preset, ext),
      ).find((p) => existingFiles.has(p));
      const job: ImageJob = {
        carId: car.id,
        dir,
        preset,
        url,
        ...(car.images?.[preset] !== undefined && {
          expectedPath: car.images[preset],
        }),
        ...(existingPath !== undefined && { existingPath }),
      };
      const skip = existingPath !== undefined && !force;
      (skip ? plan.skip : plan.download).push(job);
    }
  }
  return plan;
}

/** The fix-up hint when the catalogue doesn't point at the file on disk, or
 * null when it does. The script never rewrites TS sources itself. */
export function mismatchHint(job: ImageJob, actualPath: string): string | null {
  if (job.expectedPath === actualPath) return null;
  const now =
    job.expectedPath === undefined
      ? "currently unset"
      : `currently "${job.expectedPath}"`;
  return `set images.${job.preset} to "${actualPath}" (${now})`;
}
