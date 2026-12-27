import { rates } from "./rates.ts";

// Fetch the current 3-month EURIBOR from the ECB Statistical Data Warehouse.
// On success we update `rates.euribor3m` in-place; on failure (CORS, series
// change, offline) we quietly keep the hardcoded value from rates.ts.
// Cached in localStorage for 12 hours so we don't hit ECB on every reload: a
// fresh cache is applied and the network is skipped (#40). The series is
// monthly, so a value up to 12 h old is as good as a live one.

const CACHE_KEY = "carlease:euribor3m";
const CACHE_MAX_AGE_MS = 12 * 60 * 60 * 1000;
// A hung ECB request would otherwise keep the caption on the hardcoded value
// without "fetch failed" for as long as the tab stays open.
const FETCH_TIMEOUT_MS = 8000;

// ECB SDW series for 3-month EURIBOR. Monthly frequency (M.) — the daily
// series (D.…EURIBOR3MD_.HSTA) was retired and now 404s; monthly still
// publishes and moves slowly enough for a personal calculator.
const ECB_URL =
  "https://data-api.ecb.europa.eu/service/data/FM/M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA?lastNObservations=1&format=jsondata";

interface CacheEntry {
  value: number;
  source: string;
  timestamp: number;
}

function readCache(): CacheEntry | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (Date.now() - parsed.timestamp > CACHE_MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(value: number, source: string): void {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ value, source, timestamp: Date.now() }),
    );
  } catch {
    // localStorage disabled / full — ignore.
  }
}

interface EcbResult {
  value: number;
  date: string | null;
}

async function fetchFromECB(): Promise<EcbResult> {
  const res = await fetch(ECB_URL, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error("ECB HTTP " + res.status);
  const json = await res.json();
  // SDMX-JSON: observation at
  // dataSets[0].series[<key>].observations[<N>][0]. Walk defensively.
  const dataSets = json?.dataSets;
  const series = dataSets?.[0]?.series;
  if (!series) throw new Error("ECB payload: no series");
  const firstKey = Object.keys(series)[0];
  const obs = series[firstKey]?.observations;
  if (!obs) throw new Error("ECB payload: no observations");
  const obsKeys = Object.keys(obs);
  const lastKey = obsKeys[obsKeys.length - 1];
  const value = obs[lastKey]?.[0];
  if (typeof value !== "number") throw new Error("ECB payload: value not numeric");

  // Also read the observation date so we can display "as of YYYY-MM".
  const obsDim = json?.structure?.dimensions?.observation?.[0];
  const dateSlot = obsDim?.values?.[Number(lastKey)];
  const date = dateSlot?.id ?? null;
  return { value, date };
}

function applyRate(value: number, source: string, date: string | null): void {
  rates.euribor3m = value;
  rates.euribor3mUpdated = date || new Date().toISOString().slice(0, 7);
  rates.euribor3mSource = source;
}

// Kick off the refresh. `onChange` fires whenever the applied value differs
// from the hardcoded one so a caller can re-render / re-derive rates.
export async function refreshEuribor(onChange?: () => void): Promise<void> {
  const hardcoded = rates.euribor3m;

  const cached = readCache();
  if (cached && typeof cached.value === "number") {
    applyRate(cached.value, (cached.source || "cache") + " (cached)", null);
    if (cached.value !== hardcoded) onChange?.();
    return;
  }

  try {
    const { value, date } = await fetchFromECB();
    applyRate(value, "ECB SDW", date);
    writeCache(value, "ECB SDW");
    if (value !== hardcoded) onChange?.();
  } catch (e) {
    // Silent fallback (a timeout included): the hardcoded value stays.
    console.warn("EURIBOR live fetch failed:", e instanceof Error ? e.message : e);
    rates.euribor3mSource = "hardcoded (fetch failed)";
  }
}
