// npm run images:fetch [-- --force]
//
// Downloads every active car's `imageSources` URL into
// public/images/cars/<dir>/<preset>.<ext> (<dir> is the car id, or the model
// id for images a model's variants share). Existing files are skipped
// unless --force. Disabled cars are not fetched.
//
// The catalogue is TypeScript; Node reads it directly through type stripping
// (--experimental-strip-types on Node 22.12–22.17, default from 22.18), so
// there is no generated manifest to keep in sync. This file is .mjs because
// type-checking a Node .ts script would need @types/node; the logic worth
// type-checking lives in src/domain/imageFiles.ts.
//
// Exit codes: 0 all good, 1 any FAIL or MISMATCH, 2 usage / catalogue load error.
import { mkdir, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC_DIR = path.join(ROOT, "public");
const TIMEOUT_MS = 30_000;
// Pinned so the format is deterministic and matches what browsers get today
// (Mercedes returns AVIF for this, PNG without it).
const ACCEPT = "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8";

let force;
try {
  ({
    values: { force },
  } = parseArgs({
    options: { force: { type: "boolean", default: false } },
    strict: true,
    allowPositionals: false,
  }));
} catch (err) {
  console.error(`${err.message}\nusage: npm run images:fetch [-- --force]`);
  process.exit(2);
}

let cars, files;
try {
  ({ cars } = await import("../src/domain/cars.ts"));
  files = await import("../src/domain/imageFiles.ts");
} catch (err) {
  console.error(`could not load the catalogue: ${err.message}`);
  process.exit(2);
}

/** Public paths ("/images/cars/<dir>/<file>") of files already on disk. */
async function existingFiles() {
  const base = path.join(PUBLIC_DIR, files.CAR_IMAGE_DIR);
  const found = new Set();
  let carDirs;
  try {
    carDirs = await readdir(base, { withFileTypes: true });
  } catch (err) {
    if (err.code === "ENOENT") return found;
    throw err;
  }
  for (const dir of carDirs) {
    if (!dir.isDirectory()) continue;
    for (const name of await readdir(path.join(base, dir.name))) {
      if (!name.endsWith(".tmp"))
        found.add(`${files.CAR_IMAGE_DIR}/${dir.name}/${name}`);
    }
  }
  return found;
}

const diskPath = (publicPath) => path.join(PUBLIC_DIR, publicPath);
const kb = (n) => `${Math.round(n / 1024)} KB`;

async function download(job) {
  let res;
  try {
    res = await fetch(job.url, {
      headers: { Accept: ACCEPT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === "TimeoutError")
      return { error: `timeout after ${TIMEOUT_MS / 1000}s` };
    return { error: `network error: ${err.cause?.code ?? err.message}` };
  }
  if (!res.ok) return { error: `HTTP ${res.status}` };
  let bytes;
  try {
    bytes = new Uint8Array(await res.arrayBuffer());
  } catch (err) {
    return { error: `network error: ${err.cause?.code ?? err.message}` };
  }
  const check = files.checkImageResponse(bytes, res.headers.get("content-type"));
  if (!check.ok) return { error: check.reason };

  const publicPath = files.localImagePath(job.dir, job.preset, check.ext);
  const target = diskPath(publicPath);
  const tmp = `${target}.tmp`;
  // Write-then-rename: an interrupted run never leaves a partial file that
  // the next run would mistake for a finished download.
  try {
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(tmp, bytes);
    await rename(tmp, target);
  } catch (err) {
    await rm(tmp, { force: true });
    return { error: `write failed: ${err.message}` };
  }
  // A format change at the CDN would otherwise leave two files for one preset.
  if (job.existingPath && job.existingPath !== publicPath)
    await rm(diskPath(job.existingPath), { force: true });
  return { publicPath, size: bytes.length, note: check.note };
}

const plan = files.planDownloads(cars, await existingFiles(), { force });
let downloaded = 0;
let failed = 0;
let mismatched = 0;

const reportMismatch = (job, actualPath) => {
  const hint = files.mismatchHint(job, actualPath);
  if (hint === null) return;
  mismatched++;
  console.log(`MISMATCH ${job.dir} ${job.preset}: ${hint}`);
};

for (const job of plan.skip) {
  console.log(`SKIP ${job.dir} ${job.preset}`);
  reportMismatch(job, job.existingPath);
}

// One at a time: ~20 files, and gentler on the CDNs than a burst.
for (const job of plan.download) {
  const result = await download(job);
  if (result.error) {
    failed++;
    console.log(`FAIL ${job.dir} ${job.preset}: ${result.error}`);
    continue;
  }
  downloaded++;
  const note = result.note ? ` [${result.note}]` : "";
  console.log(
    `OK ${job.dir} ${job.preset} → ${result.publicPath} (${kb(result.size)})${note}`,
  );
  reportMismatch(job, result.publicPath);
}

if (plan.disabledCarIds.length)
  console.log(`not fetched (disabled): ${plan.disabledCarIds.join(", ")}`);
console.log(
  `downloaded ${downloaded}, skipped ${plan.skip.length}, failed ${failed}, mismatched ${mismatched}`,
);
process.exit(failed || mismatched ? 1 : 0);
