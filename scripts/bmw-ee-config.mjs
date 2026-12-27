// npm run bmw:ee -- [options] <link> [<link> …]
//
// DEV-ONLY, ON DEMAND. Reads configure.bmw.ee summary pages for a BMW import
// (#36, .kiro/skills/add-car/SKILL.md "BMW: configurator + offer + price
// list") and prints each option by code with its Estonian price and status,
// the totals, tech data and the CoSy image URLs.
//
//  - Run it only when the owner asks for an import or a spec update. Never in
//    CI, a test, a git hook or the app: nothing in src/ opens a browser or the
//    network for this, and the parsing lives in src/domain/bmwEeSummary.ts.
//  - One tab, one page at a time, --delay seconds apart (minimum 3), at most
//    --max links per run (default 25, hard cap 25). List the links and their
//    count to the owner before running.
//  - Reads only public summary pages of the links it is given: no crawling,
//    no BMW-internal APIs, no login, no UA spoofing, a fresh temporary Chrome
//    profile that is deleted afterwards (no cookies kept).
//  - Every summary visit saves a configuration on BMW's side (a configid kept
//    90 days), another reason to keep the volume low.
//
// Uses the locally installed Chrome over the DevTools protocol with Node's
// built-in fetch/WebSocket: no npm dependency.
//
// Options:
//   --model M --variant V --codes A,B,C   build a link from codes (repeatable
//                                         with positional links)
//   --json FILE      also write the results as JSON ("-" = stdout)
//   --chrome PATH    Chrome binary (else $CHROME_PATH, else auto-detect)
//   --delay SEC      pause between links (default 5, minimum 3)
//   --timeout SEC    per link (default 90)
//   --max N          cap per run (default 25, at most 25)
//
// Exit: 0 all links read; 1 any FAIL; 2 usage error or Chrome not found.
import { spawn, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { homedir, platform, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  buildConfigureUrl,
  codesFromUrl,
  formatReport,
  linkProblem,
  parseSummary,
} from "../src/domain/bmwEeSummary.ts";

const HARD_MAX = 25;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function usage(message) {
  if (message) console.error("error: " + message);
  console.error(
    "usage: npm run bmw:ee -- [--json FILE] [--chrome PATH] [--delay SEC] [--timeout SEC] [--max N]\n" +
      "                         [--model M --variant V --codes A,B,C] <https://configure.bmw.ee/…> …",
  );
  process.exit(2);
}

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      model: { type: "string" },
      variant: { type: "string" },
      codes: { type: "string" },
      json: { type: "string" },
      chrome: { type: "string" },
      delay: { type: "string", default: "5" },
      timeout: { type: "string", default: "90" },
      max: { type: "string", default: String(HARD_MAX) },
      help: { type: "boolean", short: "h" },
    },
  });
} catch (e) {
  usage(e.message);
}
if (args.values.help) usage();
const delay = Number(args.values.delay);
const timeout = Number(args.values.timeout);
const max = Number(args.values.max);
if (!(delay >= 3)) usage("--delay must be at least 3 seconds");
if (!(timeout > 0)) usage("--timeout must be > 0");
if (!(Number.isInteger(max) && max >= 1 && max <= HARD_MAX))
  usage(`--max must be 1–${HARD_MAX}`);

const links = [...args.positionals];
if (args.values.codes !== undefined) {
  if (!args.values.model || !args.values.variant)
    usage("--codes needs --model and --variant");
  try {
    links.push(
      buildConfigureUrl({
        model: args.values.model,
        variant: args.values.variant,
        codes: args.values.codes.split(",").filter(Boolean),
      }),
    );
  } catch (e) {
    usage(e.message);
  }
}
if (links.length === 0) usage("no link given");
for (const link of links) {
  const problem = linkProblem(link);
  if (problem) usage(problem);
}
if (links.length > max)
  usage(`${links.length} links but --max is ${max}; split the run`);

function findChrome() {
  const candidates = [];
  if (args.values.chrome) return args.values.chrome;
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (platform() === "darwin") {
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

const chromePath = findChrome();
if (!chromePath || !existsSync(chromePath))
  usage("Chrome not found; pass --chrome PATH or set CHROME_PATH");

// --- Chrome + DevTools protocol ----------------------------------------------

let chrome;
let profileDir;
async function cleanup() {
  if (chrome && chrome.exitCode === null) {
    chrome.kill("SIGTERM");
    await Promise.race([new Promise((r) => chrome.once("exit", r)), sleep(3000)]);
    if (chrome.exitCode === null) chrome.kill("SIGKILL");
  }
  if (profileDir) await rm(profileDir, { recursive: true, force: true });
}
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, async () => {
    await cleanup();
    process.exit(130);
  });
}

async function startChrome() {
  profileDir = await mkdtemp(join(tmpdir(), "bmw-ee-config-"));
  chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--window-size=1440,2000",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  return await new Promise((resolve, reject) => {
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
    chrome.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited (${code}) before DevTools was ready`));
    });
  });
}

async function openTab(port) {
  const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error("DevTools WebSocket failed"));
  });
  let nextId = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) {
      pending.get(d.id)(d);
      pending.delete(d.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => reject(new Error(`${method} timed out`)), 15000);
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
  const close = async () => {
    ws.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(() => {});
  };
  await send("Page.enable");
  await send("Runtime.enable");
  return { send, evaluate, close };
}

// Page scripts. The summary lives in shadow DOM, so they walk shadow roots.
const TEXT_NODES = `(() => { const out = []; const walk = (n) => { if (!n) return;
  if (n.nodeType === 3) { const t = n.textContent.trim(); if (t) out.push(t); return; }
  if (n.nodeType !== 1 && n.nodeType !== 11) return;
  if (n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
  if (n.shadowRoot) walk(n.shadowRoot); for (const c of n.childNodes) walk(c); };
  walk(document.body); return out; })()`;
const CLICK = (label) => `(() => { const all = []; const walk = (n) => {
  if (!n || (n.nodeType !== 1 && n.nodeType !== 11)) return; if (n.nodeType === 1) all.push(n);
  if (n.shadowRoot) walk(n.shadowRoot); for (const c of n.children || []) walk(c); };
  walk(document.body);
  const el = all.find((e) => (e.tagName === 'BUTTON' || e.tagName === 'A' || e.getAttribute?.('role') === 'button')
    && e.textContent.trim() === ${JSON.stringify(label)});
  if (el) { el.click(); return true; } return false; })()`;
const IMAGES = `(() => { const out = []; const seen = new Set(); const walk = (n) => {
  if (!n || (n.nodeType !== 1 && n.nodeType !== 11)) return;
  if (n.tagName === 'IMG') { const u = n.currentSrc || n.src; if (u && /cosy/i.test(u) && !seen.has(u)) {
    seen.add(u); out.push({ url: u, width: n.naturalWidth || n.width, height: n.naturalHeight || n.height, alt: n.alt || '' }); } }
  if (n.shadowRoot) walk(n.shadowRoot); for (const c of n.children || []) walk(c); };
  walk(document.documentElement); return out; })()`;

async function poll(fn, ms, what) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const v = await fn();
    if (v) return v;
    await sleep(1000);
  }
  throw new Error(`${what} not reached within ${ms / 1000} s`);
}

async function readLink(port, link) {
  const tab = await openTab(port);
  try {
    await tab.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 2000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await tab.send("Page.navigate", { url: link });
    const hasSummary = async () => ((await tab.evaluate(TEXT_NODES)) ?? []).includes("Hinnaülevaade.");
    // A short link may land on the summary already; otherwise click
    // "Kokkuvõte" once the page has rendered it.
    try {
      await poll(async () => (await hasSummary()) || (await tab.evaluate(CLICK("Kokkuvõte"))), 60000, '"Kokkuvõte" button');
    } catch (e) {
      const lines = ((await tab.evaluate(TEXT_NODES)) ?? []).slice(0, 30);
      throw new Error(`${e.message}; first text lines:\n  ${lines.join("\n  ")}`);
    }
    // Stable = the summary block is there and the text count didn't change
    // between two polls.
    let last = -1;
    let stable = 0;
    const tokens = await poll(
      async () => {
        const t = (await tab.evaluate(TEXT_NODES)) ?? [];
        stable = t.includes("Hinnaülevaade.") && t.length === last ? stable + 1 : 0;
        last = t.length;
        return stable >= 1 ? t : null;
      },
      40000,
      'stable "Hinnaülevaade." summary',
    );
    const finalUrl = await tab.evaluate("location.href");
    const images = (await tab.evaluate(IMAGES)) ?? [];
    return { tokens, finalUrl, images };
  } finally {
    await tab.close();
  }
}

// --- Run -----------------------------------------------------------------------

const results = [];
let failed = 0;
console.error(`${links.length} link(s), ${delay} s apart, Chrome: ${chromePath}`);
try {
  const port = await startChrome();
  for (const [i, link] of links.entries()) {
    if (i > 0) await sleep(delay * 1000);
    const retrieved = new Date().toISOString().slice(0, 10);
    let attempt = 0;
    for (;;) {
      attempt++;
      try {
        const page = await Promise.race([
          readLink(port, link),
          sleep(timeout * 1000).then(() => {
            throw new Error(`timed out after ${timeout} s`);
          }),
        ]);
        const summary = parseSummary(page.tokens);
        const requested = codesFromUrl(link)?.codes ?? [];
        const resolvedLink = codesFromUrl(page.finalUrl);
        const resolved = resolvedLink?.codes.length
          ? resolvedLink.codes
          : summary.rows.map((r) => r.raw);
        const asked = codesFromUrl(link);
        if (asked && resolvedLink && (asked.model !== resolvedLink.model || asked.variant !== resolvedLink.variant))
          throw new Error(`redirected to ${resolvedLink.model}/${resolvedLink.variant}, asked for ${asked.model}/${asked.variant}`);
        if (Math.abs(summary.derived.totalsDiff) > 2)
          throw new Error(`totals off by ${summary.derived.totalsDiff} € (base + options + VAT + reg ≠ Hind kokku)`);
        const report = { inputUrl: link, finalUrl: page.finalUrl, retrieved, summary, requested, resolved, images: page.images };
        console.log(formatReport(report));
        console.log("");
        results.push({ ok: true, ...report });
        break;
      } catch (e) {
        if (attempt < 2 && !/structure changed|totals off|redirected/.test(e.message)) {
          console.error(`retry ${link}: ${e.message}`);
          await sleep(delay * 1000);
          continue;
        }
        failed++;
        console.log(`FAIL ${link}: ${e.message}\n`);
        results.push({ ok: false, inputUrl: link, error: e.message });
        break;
      }
    }
  }
} catch (e) {
  console.error("error: " + e.message);
  failed++;
} finally {
  await cleanup();
}
if (args.values.json) {
  const json = JSON.stringify(results, null, 2);
  if (args.values.json === "-") console.log(json);
  else await writeFile(args.values.json, json + "\n");
}
process.exit(failed ? 1 : 0);
