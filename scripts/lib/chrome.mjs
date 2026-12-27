// Local Chrome over the DevTools protocol, shared by scripts/bmw-ee-config.mjs
// and scripts/smoke.mjs. Node built-ins only (fetch, WebSocket): no npm
// dependency.
//
// Parallel runs must not collide (#44): Chrome binds --remote-debugging-port=0
// (the OS picks a free port, read back from "DevTools listening on …"), and
// every launch gets a fresh mkdtemp profile that close() deletes.
import { spawn, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, platform, tmpdir } from "node:os";
import { join } from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** `explicit` (a --chrome flag), else $CHROME_PATH, else the usual install paths. */
export function findChrome(explicit) {
  if (explicit) return explicit;
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (platform() === "darwin") {
    const candidates = [];
    for (const base of ["/Applications", join(homedir(), "Applications")]) {
      candidates.push(join(base, "Google Chrome.app/Contents/MacOS/Google Chrome"));
      candidates.push(join(base, "Chromium.app/Contents/MacOS/Chromium"));
    }
    return candidates.find((p) => existsSync(p));
  }
  for (const name of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
    try {
      return execFileSync("which", [name], { encoding: "utf8" }).trim() || undefined;
    } catch {
      // not on PATH
    }
  }
  return undefined;
}

/**
 * Starts headless Chrome with a throwaway profile. Resolves to
 * `{ port, close }`; `close()` stops Chrome and deletes the profile, and also
 * runs on SIGINT/SIGTERM (then the process exits 130).
 */
export async function launchChrome(chromePath, { profilePrefix = "chrome-", windowSize = "1440,2000" } = {}) {
  const profileDir = await mkdtemp(join(tmpdir(), profilePrefix));
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      `--window-size=${windowSize}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  let closed = false;
  async function close() {
    if (closed) return;
    closed = true;
    if (chrome.exitCode === null && chrome.signalCode === null) {
      chrome.kill("SIGTERM");
      await Promise.race([new Promise((r) => chrome.once("exit", r)), sleep(3000)]);
      if (chrome.exitCode === null && chrome.signalCode === null) chrome.kill("SIGKILL");
    }
    await rm(profileDir, { recursive: true, force: true });
  }
  for (const sig of ["SIGINT", "SIGTERM"]) {
    process.once(sig, async () => {
      await close();
      process.exit(130);
    });
  }
  try {
    const port = await new Promise((resolve, reject) => {
      let buf = "";
      const timer = setTimeout(() => reject(new Error("Chrome did not start within 20 s")), 20000);
      chrome.stderr.on("data", (chunk) => {
        buf += chunk;
        const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) {
          clearTimeout(timer);
          resolve(new URL(m[1]).port);
        }
      });
      chrome.once("error", (e) => {
        clearTimeout(timer);
        reject(new Error(`Chrome failed to start: ${e.message}`));
      });
      chrome.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Chrome exited (${code}) before DevTools was ready`));
      });
    });
    return { port, close };
  } catch (e) {
    await close();
    throw e;
  }
}

/**
 * Opens a tab and connects to it. Returns `{ send, evaluate, on, close }`:
 * `send(method, params)` is one CDP command, `evaluate(expr)` returns the
 * by-value result of an (awaited) expression, `on(method, fn)` subscribes to
 * a CDP event.
 */
export async function openTab(port, { commandTimeoutMs = 15000 } = {}) {
  const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error("DevTools WebSocket failed"));
  });
  let nextId = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) {
      pending.get(d.id)(d);
      pending.delete(d.id);
    } else if (d.method) {
      for (const fn of listeners.get(d.method) ?? []) fn(d.params);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => reject(new Error(`${method} timed out`)), commandTimeoutMs);
      pending.set(id, (d) => {
        clearTimeout(timer);
        if (d.error) reject(new Error(`${method}: ${d.error.message}`));
        else resolve(d.result);
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) =>
    (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }))
      ?.result?.value;
  const on = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, []);
    listeners.get(method).push(fn);
  };
  const close = async () => {
    ws.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(() => {});
  };
  await send("Page.enable");
  await send("Runtime.enable");
  return { send, evaluate, on, close };
}
