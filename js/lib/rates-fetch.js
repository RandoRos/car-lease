(function (CL) {
  // Try to fetch the current 3-month EURIBOR from the ECB Statistical Data
  // Warehouse (data-api.ecb.europa.eu). If it works, we update
  // `CL.data.rates.euribor3m` in-place; if it fails (CORS drift, series key
  // changes, offline) we quietly keep the hardcoded value from rates.js.
  //
  // Cached in localStorage for 12 hours so we don't hit ECB on every reload.
  // Bump CACHE_MAX_AGE_MS if you want fresher / less-frequent updates.

  const CACHE_KEY = "carlease:euribor3m";
  const CACHE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

  // ECB SDW series for 3-month EURIBOR. Monthly frequency (M.) — the daily
  // series (D.…EURIBOR3MD_.HSTA) was retired and now 404s; monthly still
  // publishes and moves slowly enough for a personal calculator. See:
  // https://data.ecb.europa.eu/data/data-categories/financial-markets-and-interest-rates
  const ECB_URL =
    "https://data-api.ecb.europa.eu/service/data/FM/M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA?lastNObservations=1&format=jsondata";

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.timestamp > CACHE_MAX_AGE_MS) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function writeCache(value, source) {
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ value, source, timestamp: Date.now() }),
      );
    } catch (_) {
      // localStorage disabled / full — ignore.
    }
  }

  async function fetchFromECB() {
    const res = await fetch(ECB_URL, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("ECB HTTP " + res.status);
    const json = await res.json();
    // SDMX-JSON: the observation lives at
    // dataSets[0].series["0:0:0:0:0:0:0"].observations["N"][0]
    // where N is the observation index. Walk defensively.
    const dataSets = json && json.dataSets;
    const series = dataSets && dataSets[0] && dataSets[0].series;
    if (!series) throw new Error("ECB payload: no series");
    const firstKey = Object.keys(series)[0];
    const obs = series[firstKey] && series[firstKey].observations;
    if (!obs) throw new Error("ECB payload: no observations");
    const obsKeys = Object.keys(obs);
    const lastKey = obsKeys[obsKeys.length - 1];
    const value = obs[lastKey] && obs[lastKey][0];
    if (typeof value !== "number") throw new Error("ECB payload: value not numeric");

    // Also read the observation date so we can display "as of YYYY-MM-DD".
    const dims = json.structure && json.structure.dimensions;
    const obsDim = dims && dims.observation && dims.observation[0];
    const dateSlot = obsDim && obsDim.values && obsDim.values[Number(lastKey)];
    const date = dateSlot && dateSlot.id ? dateSlot.id : null;
    return { value, date };
  }

  function applyRate(value, source, date) {
    CL.data.rates.euribor3m = value;
    CL.data.rates.euribor3mUpdated = date || new Date().toISOString().slice(0, 10);
    CL.data.rates.euribor3mSource = source;
  }

  // Kick off the refresh. Returns a promise that resolves when we've either
  // applied a live/cached rate or given up (in which case the hardcoded
  // value stays). Callers pass a callback for the "value changed" event so
  // they can re-render.
  CL.lib.refreshEuribor = async function (onChange) {
    const hardcoded = CL.data.rates.euribor3m;

    const cached = readCache();
    if (cached && typeof cached.value === "number") {
      applyRate(cached.value, (cached.source || "cache") + " (cached)", null);
      if (cached.value !== hardcoded && typeof onChange === "function") onChange();
    }

    try {
      const { value, date } = await fetchFromECB();
      applyRate(value, "ECB SDW", date);
      writeCache(value, "ECB SDW");
      if (value !== hardcoded && typeof onChange === "function") onChange();
    } catch (e) {
      // Silent fallback — leave whatever was applied (cache or hardcoded).
      console.warn("EURIBOR live fetch failed:", e && e.message);
      if (!cached) {
        CL.data.rates.euribor3mSource = "hardcoded (fetch failed)";
      }
    }
  };
})(window.CarLease);
