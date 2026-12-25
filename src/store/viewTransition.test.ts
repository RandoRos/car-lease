import { afterEach, describe, expect, it, vi } from "vitest";
import { IMAGE_WAIT_MS, settleWithin, withViewTransition } from "./viewTransition.ts";

// Vitest runs in node: stub just the bits of document / matchMedia that
// withViewTransition touches.

function stubMatchMedia(reduced: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: reduced && q.includes("prefers-reduced-motion"),
  }));
}

interface FakeImg {
  complete: boolean;
  decode: () => Promise<void>;
}

function stubDocument(opts: { withApi: boolean; imgs?: FakeImg[] }) {
  let pending: Promise<void> | undefined;
  const startViewTransition = vi.fn((cb: () => Promise<void> | void) => {
    pending = Promise.resolve(cb());
    return {};
  });
  vi.stubGlobal("document", {
    ...(opts.withApi ? { startViewTransition } : {}),
    querySelectorAll: () => opts.imgs ?? [],
  });
  return { startViewTransition, done: () => pending };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("withViewTransition", () => {
  it("calls update directly when the API is missing", () => {
    stubDocument({ withApi: false });
    stubMatchMedia(false);
    const update = vi.fn();
    withViewTransition(update);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("calls update directly when there is no document at all", () => {
    const update = vi.fn();
    withViewTransition(update);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("skips the transition under prefers-reduced-motion", () => {
    const { startViewTransition } = stubDocument({ withApi: true });
    stubMatchMedia(true);
    const update = vi.fn();
    withViewTransition(update);
    expect(update).toHaveBeenCalledTimes(1);
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it("otherwise runs update inside startViewTransition", async () => {
    const { startViewTransition, done } = stubDocument({ withApi: true });
    stubMatchMedia(false);
    const update = vi.fn();
    withViewTransition(update);
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
    await done();
  });

  it("waits for an undecoded preview image, but no longer than the cap", async () => {
    vi.useFakeTimers();
    const never: FakeImg = { complete: false, decode: () => new Promise(() => {}) };
    const { done } = stubDocument({ withApi: true, imgs: [never] });
    stubMatchMedia(false);
    let finished = false;
    withViewTransition(() => {});
    void done()!.then(() => (finished = true));
    await vi.advanceTimersByTimeAsync(IMAGE_WAIT_MS - 1);
    expect(finished).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(finished).toBe(true);
  });

  it("does not wait for images that are already complete", async () => {
    const decode = vi.fn(() => Promise.resolve());
    const { done } = stubDocument({
      withApi: true,
      imgs: [{ complete: true, decode }],
    });
    stubMatchMedia(false);
    withViewTransition(() => {});
    await done();
    expect(decode).not.toHaveBeenCalled();
  });
});

describe("settleWithin", () => {
  it("resolves as soon as the promise resolves", async () => {
    vi.useFakeTimers();
    let done = false;
    void settleWithin(Promise.resolve(), 1000).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toBe(true);
  });

  it("resolves (does not reject) when the promise rejects", async () => {
    await expect(settleWithin(Promise.reject(new Error("decode")), 1000)).resolves.toBe(
      undefined,
    );
  });

  it("resolves after the timeout when the promise never settles", async () => {
    vi.useFakeTimers();
    let done = false;
    void settleWithin(new Promise(() => {}), 100).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(99);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
  });
});
