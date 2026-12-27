import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rates } from "./rates.ts";
import { refreshEuribor } from "./ratesFetch.ts";

// `rates` is a mutable module singleton that refreshEuribor() writes into, so
// every test restores it from this snapshot.
const original = { ...rates };
const HARDCODED = original.euribor3m;

const CACHE_KEY = "carlease:euribor3m";
const HOUR = 60 * 60 * 1000;
const NOW = new Date("2026-09-15T10:00:00Z");

// Vitest runs this suite in the node environment, which has no usable
// localStorage, so back it with a plain Map.
function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => void map.delete(k),
    setItem: (k, v) => void map.set(k, String(v)),
  };
}

// Shape of the ECB SDMX-JSON response, trimmed to the fields ratesFetch reads.
function ecbPayload(value: unknown, month = "2026-08") {
  return {
    dataSets: [{ series: { "0:0:0:0:0:0:0": { observations: { "0": [value] } } } }],
    structure: {
      dimensions: { observation: [{ id: "TIME_PERIOD", values: [{ id: month }] }] },
    },
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function seedCache(value: number, ageMs: number, source = "ECB SDW") {
  localStorage.setItem(
    CACHE_KEY,
    JSON.stringify({ value, source, timestamp: NOW.getTime() - ageMs }),
  );
}

let storage: Storage;
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  Object.assign(rates, original);
  delete rates.euribor3mSource;
  storage = memoryStorage();
  vi.stubGlobal("localStorage", storage);
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  // Only fake Date so cache age is deterministic; real timers keep the
  // awaited fetch/json promises resolving normally.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  // The fallback path logs a warning by design; keep test output clean.
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.assign(rates, original);
  delete rates.euribor3mSource;
});

describe("refreshEuribor: live ECB fetch", () => {
  it("applies a valid ECB payload and writes the cache", async () => {
    fetchMock.mockResolvedValue(jsonResponse(ecbPayload(2.034, "2026-08")));

    await refreshEuribor();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "FM/M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA",
    );
    expect(rates.euribor3m).toBe(2.034);
    expect(rates.euribor3mUpdated).toBe("2026-08");
    expect(rates.euribor3mSource).toBe("ECB SDW");

    const cached = JSON.parse(storage.getItem(CACHE_KEY)!);
    expect(cached).toEqual({ value: 2.034, source: "ECB SDW", timestamp: NOW.getTime() });
  });

  it("reads the last observation and its matching month", async () => {
    const payload = {
      dataSets: [{ series: { "0:0": { observations: { "0": [2.1], "1": [2.2] } } } }],
      structure: {
        dimensions: { observation: [{ values: [{ id: "2026-07" }, { id: "2026-08" }] }] },
      },
    };
    fetchMock.mockResolvedValue(jsonResponse(payload));

    await refreshEuribor();

    expect(rates.euribor3m).toBe(2.2);
    expect(rates.euribor3mUpdated).toBe("2026-08");
  });

  it("falls back to the current month when the payload has no observation date", async () => {
    const payload = ecbPayload(2.2) as { structure?: unknown };
    delete payload.structure;
    fetchMock.mockResolvedValue(jsonResponse(payload));

    await refreshEuribor();

    expect(rates.euribor3m).toBe(2.2);
    expect(rates.euribor3mUpdated).toBe("2026-09");
  });
});

describe("refreshEuribor: cache", () => {
  // #40 reversed the old "apply the cache, then fetch anyway" behaviour: a
  // fresh cache now short-circuits the network.
  it("applies a fresh cache and skips the network", async () => {
    seedCache(2.2, 1 * HOUR);
    fetchMock.mockResolvedValue(jsonResponse(ecbPayload(2.3)));

    await refreshEuribor();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(rates.euribor3m).toBe(2.2);
    expect(rates.euribor3mSource).toBe("ECB SDW (cached)");
  });

  it("an 11 h cache is fresh: no fetch", async () => {
    seedCache(2.2, 11 * HOUR);
    fetchMock.mockResolvedValue(jsonResponse({}, 503));

    await refreshEuribor();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(rates.euribor3m).toBe(2.2);
    expect(rates.euribor3mSource).toBe("ECB SDW (cached)");
  });

  it("a cache exactly 12 h old is still fresh: no fetch", async () => {
    seedCache(2.2, 12 * HOUR);

    await refreshEuribor();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(rates.euribor3m).toBe(2.2);
    expect(rates.euribor3mSource).toBe("ECB SDW (cached)");
  });

  it("ignores a cache older than 12h and fetches", async () => {
    seedCache(2.2, 12 * HOUR + 1);
    let rateDuringFetch: number | undefined;
    fetchMock.mockImplementation(async () => {
      rateDuringFetch = rates.euribor3m;
      throw new TypeError("Failed to fetch");
    });

    await refreshEuribor();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(rateDuringFetch).toBe(HARDCODED);
    expect(rates.euribor3m).toBe(HARDCODED);
    expect(rates.euribor3mSource).toBe("hardcoded (fetch failed)");
  });

  it("ignores an unparseable cache entry", async () => {
    storage.setItem(CACHE_KEY, "{not json");
    fetchMock.mockResolvedValue(jsonResponse({}, 500));

    await refreshEuribor();

    expect(rates.euribor3m).toBe(HARDCODED);
    expect(rates.euribor3mSource).toBe("hardcoded (fetch failed)");
  });
});

describe("refreshEuribor: fallback without a cache", () => {
  const failures: [string, () => Response | Promise<Response>][] = [
    ["HTTP error", () => jsonResponse({}, 404)],
    ["network error", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["missing series", () => jsonResponse({ dataSets: [{}] })],
    ["missing observations", () => jsonResponse({ dataSets: [{ series: { "0": {} } }] })],
    ["non-numeric value", () => jsonResponse(ecbPayload("2.034"))],
    ["null value", () => jsonResponse(ecbPayload(null))],
  ];

  it.each(failures)("%s keeps the hardcoded rate", async (_name, respond) => {
    fetchMock.mockImplementation(respond);
    const onChange = vi.fn();

    await refreshEuribor(onChange);

    expect(rates.euribor3m).toBe(HARDCODED);
    expect(rates.euribor3mUpdated).toBe(original.euribor3mUpdated);
    expect(rates.euribor3mSource).toBe("hardcoded (fetch failed)");
    expect(storage.getItem(CACHE_KEY)).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("refreshEuribor: onChange", () => {
  it("does not fire when the live value equals the hardcoded rate", async () => {
    fetchMock.mockResolvedValue(jsonResponse(ecbPayload(HARDCODED)));
    const onChange = vi.fn();

    await refreshEuribor(onChange);

    expect(rates.euribor3mSource).toBe("ECB SDW");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("fires when the live value differs from the hardcoded rate", async () => {
    fetchMock.mockResolvedValue(jsonResponse(ecbPayload(HARDCODED + 0.1)));
    const onChange = vi.fn();

    await refreshEuribor(onChange);

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("fires once for a differing fresh cached value, without fetching", async () => {
    seedCache(HARDCODED + 0.1, 1 * HOUR);
    fetchMock.mockResolvedValue(jsonResponse({}, 500));
    const onChange = vi.fn();

    await refreshEuribor(onChange);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not fire, and does not fetch, when a fresh cache equals the hardcoded rate", async () => {
    seedCache(HARDCODED, 1 * HOUR);
    fetchMock.mockResolvedValue(jsonResponse(ecbPayload(HARDCODED)));
    const onChange = vi.fn();

    await refreshEuribor(onChange);

    expect(onChange).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("refreshEuribor: timeout", () => {
  it("passes an 8 s AbortSignal.timeout signal to fetch", async () => {
    const controller = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
    fetchMock.mockResolvedValue(jsonResponse(ecbPayload(2.034)));

    await refreshEuribor();

    expect(timeout).toHaveBeenCalledWith(8000);
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.signal).toBe(controller.signal);
  });

  it("a timed-out fetch keeps the hardcoded rate, writes no cache and does not fire", async () => {
    const controller = new AbortController();
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
    // What fetch rejects with when the timeout signal aborts it.
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal!.addEventListener("abort", () =>
            reject(new DOMException("signal timed out", "TimeoutError")),
          );
        }),
    );
    const onChange = vi.fn();

    const pending = refreshEuribor(onChange);
    controller.abort();
    await pending;

    expect(rates.euribor3m).toBe(HARDCODED);
    expect(rates.euribor3mSource).toBe("hardcoded (fetch failed)");
    expect(storage.getItem(CACHE_KEY)).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
