// npm run smoke -- [--out DIR] [--dist DIR] [--chrome PATH] [--online] [--timeout SEC]
//
// Browser smoke test of a built dist/ (#44): run `npm run build` first. Not
// part of CI or npm test; run it after UI changes (AGENTS.md "Verification").
//
//  - Serves dist/ from a node:http server on 127.0.0.1 port 0 (the OS picks a
//    free port, so parallel runs never collide) and drives headless Chrome
//    (scripts/lib/chrome.mjs: --remote-debugging-port=0, throwaway profile).
//  - Requests that don't go to that server (Google Fonts, the ECB EURIBOR
//    fetch) are failed with BlockedByClient and listed as "blocked external",
//    so the run is deterministic and works offline. --online lets them through.
//  - At 390×844 (mobile) and 1440×900, in order: load; the "Model" radiogroup
//    lists every active model (domain/smoke.ts pickerLabels); the summary,
//    TCO heading and mobile bar show one all-in delta (data-allin-delta, #40;
//    the bar is hidden at 1440 but in the DOM); the comparison sorts by
//    "Total over term" ascending (aria-sort); screenshot initial; key 3
//    changes the selection; screenshot full; key 1 restores it;
//    toggle the first enabled unchecked option checkbox; pick another enabled
//    option in the first option group <select>; switch every "<model>
//    variant" <select> and check its card's radio follows; move the
//    Downpayment slider; click every model radio; open "Total Cost of
//    Ownership" (aria-expanded=true, body visible); the all-in delta agrees
//    again; screenshot tco; clicking "Liising / kuu" moves aria-sort there,
//    a second click flips it to descending; key R
//    restores the default car and downpayment; no horizontal overflow.
//  - Fails on any uncaught exception, console.error, error log entry, local
//    response ≥ 400 or failed local request. console.warn is reported only.
//    Not counted (domain/smoke.ts isBrowserNoise): the browser's own
//    /favicon.ico request, and output of extensions a managed Chrome
//    force-installs (their isolated worlds, chrome.runtime errors).
//
// Output: <out>/<width>-<step>.png (full page), <out>/report.json, one
// PASS/FAIL line per check and a summary. --out defaults to a fresh
// mkdtemp dir under the OS temp dir (printed), never the repo.
//
// Exit: 0 pass; 1 any check or browser error failed; 2 usage error, no
// dist/index.html, or Chrome not found.
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { activeCars } from "../src/domain/cars.ts";
import { modelsFor } from "../src/domain/models.ts";
import {
  activeSort,
  allInDeltaCheck,
  isBrowserNoise,
  isLocalRequest,
  pickerLabels,
  SMOKE_WIDTHS,
  smokeVerdict,
} from "../src/domain/smoke.ts";
import { findChrome, launchChrome, openTab, sleep } from "./lib/chrome.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function usage(message) {
  if (message) console.error("error: " + message);
  console.error(
    "usage: npm run smoke -- [--out DIR] [--dist DIR] [--chrome PATH] [--online] [--timeout SEC]",
  );
  process.exit(2);
}

let args;
try {
  args = parseArgs({
    allowPositionals: false,
    options: {
      out: { type: "string" },
      dist: { type: "string", default: "dist" },
      chrome: { type: "string" },
      online: { type: "boolean", default: false },
      timeout: { type: "string", default: "120" },
      help: { type: "boolean", short: "h" },
    },
  });
} catch (e) {
  usage(e.message);
}
if (args.values.help) usage();
const timeoutSec = Number(args.values.timeout);
if (!(timeoutSec > 0)) usage("--timeout must be > 0");
const distDir = path.resolve(ROOT, args.values.dist);
if (!existsSync(path.join(distDir, "index.html")))
  usage(`no ${path.join(distDir, "index.html")}; run \`npm run build\` first`);
const chromePath = findChrome(args.values.chrome);
if (!chromePath || !existsSync(chromePath))
  usage("Chrome not found; pass --chrome PATH or set CHROME_PATH");
const outDir = args.values.out
  ? path.resolve(args.values.out)
  : await mkdtemp(path.join(tmpdir(), "car-lease-smoke-"));
await mkdir(outDir, { recursive: true });

// --- Static server -------------------------------------------------------------

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const server = createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = path.resolve(distDir, "." + urlPath);
    // Never serve outside dist/ (../ in the URL).
    if (file !== distDir && !file.startsWith(distDir + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    if ((await stat(file).catch(() => null))?.isDirectory()) file = path.join(file, "index.html");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

// --- Page helpers ----------------------------------------------------------------

const SETTLE_MS = 400;

async function waitFor(tab, expression, ms = 10000) {
  const until = Date.now() + ms;
  for (;;) {
    const v = await tab.evaluate(expression);
    if (v) return v;
    if (Date.now() > until) return v;
    await sleep(100);
  }
}

async function screenshot(tab, file) {
  // Wait for images (they swap per preset) and the view transition, then
  // capture the whole page, not only the viewport.
  await waitFor(tab, "[...document.images].every((i) => i.complete)", 10000);
  await sleep(SETTLE_MS);
  const { cssContentSize } = await tab.send("Page.getLayoutMetrics");
  const { data } = await tab.send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 },
  });
  await writeFile(file, Buffer.from(data, "base64"));
  return file;
}

async function key(tab, k) {
  // Hotkeys are ignored while an input/select has focus (store.tsx).
  await tab.evaluate("document.activeElement && document.activeElement.blur && document.activeElement.blur(), true");
  const code = /\d/.test(k) ? "Digit" + k : "Key" + k.toUpperCase();
  const vk = k.toUpperCase().charCodeAt(0);
  await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, text: k, windowsVirtualKeyCode: vk });
  await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk });
}

// Selection fingerprint: checked checkboxes + option-group <select> values.
const SIGNATURE = `JSON.stringify([
  [...document.querySelectorAll('input[type=checkbox]')].map((c) => c.checked ? 1 : 0).join(''),
  [...document.querySelectorAll('select')].filter((s) => [...s.options].some((o) => o.value.includes('#'))).map((s) => s.value),
])`;

const RADIOS = `[...document.querySelectorAll('[role=radiogroup][aria-label=Model] input[type=radio]')]`;

// React controlled inputs: set through the native setter, then fire the event
// React listens to, as a user's input would.
const SET_VALUE = `(el, proto, value, type) => {
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  el.dispatchEvent(new Event(type, { bubbles: true }));
}`;

// --- Run one width -----------------------------------------------------------------

const expectedLabels = pickerLabels(modelsFor(activeCars));
const checks = [];
const problems = [];
const warnings = [];
const blocked = new Set();
const shots = [];

async function runWidth(port, width) {
  const mobile = width < 768;
  const check = (name, ok, detail) => checks.push({ width, name, ok: !!ok, ...(detail ? { detail } : {}) });
  const tab = await openTab(port);
  // #40: one all-in delta in every place that shows it.
  const checkAllInDelta = async (when) => {
    const values = await tab.evaluate(
      `[...document.querySelectorAll('[data-allin-delta]')].map((e) => e.getAttribute('data-allin-delta'))`,
    );
    const v = allInDeltaCheck(values);
    check(`all-in delta identical in summary, TCO and mobile bar (${when})`, v.ok, v.detail);
  };
  const SORT_HEADERS = `[...document.querySelectorAll('th[scope=col]')].filter((th) => th.querySelector('button'))`;
  const sortState = async () =>
    activeSort(
      await tab.evaluate(
        `${SORT_HEADERS}.map((th) => ({ label: th.textContent.replace(/[▲▼]/g, '').trim(), sort: th.getAttribute('aria-sort') }))`,
      ),
    );
  const clickSort = (label) =>
    tab.evaluate(
      `${SORT_HEADERS}.find((th) => th.textContent.replace(/[▲▼]/g, '').trim() === ${JSON.stringify(label)})?.querySelector('button').click()`,
    );
  try {
    const blockedIds = new Set();
    // Only the page's main world counts: extension content scripts (a managed
    // Chrome force-installs some even into a fresh profile) log from their
    // own isolated contexts.
    const pageContexts = new Set();
    tab.on("Runtime.executionContextCreated", ({ context }) => {
      if (context.auxData?.isDefault) pageContexts.add(context.id);
    });
    const fromPage = (id) => id === undefined || pageContexts.has(id);
    const report = (p) => {
      if (!isBrowserNoise(p, origin)) problems.push(p);
    };
    tab.on("Runtime.exceptionThrown", ({ exceptionDetails: d }) => {
      if (!fromPage(d.executionContextId)) return;
      report({
        width,
        kind: "exception",
        text: d.exception?.description?.split("\n")[0] ?? d.text,
        url: d.url,
      });
    });
    tab.on("Runtime.consoleAPICalled", ({ type, args: a, executionContextId }) => {
      if (!fromPage(executionContextId)) return;
      const text = a.map((x) => x.value ?? x.description ?? "").join(" ");
      if (type === "error" || type === "assert") report({ width, kind: "console.error", text });
      else if (type === "warning") warnings.push({ width, text });
    });
    tab.on("Log.entryAdded", ({ entry }) => {
      if (entry.level !== "error") return;
      if (entry.url && !isLocalRequest(entry.url, origin)) return; // blocked external
      if (entry.networkRequestId && blockedIds.has(entry.networkRequestId)) return;
      report({ width, kind: "log.error", text: entry.text, url: entry.url });
    });
    tab.on("Network.responseReceived", ({ response }) => {
      if (isLocalRequest(response.url, origin) && response.status >= 400)
        report({ width, kind: "http", text: `HTTP ${response.status}`, url: response.url });
    });
    const requestUrls = new Map();
    tab.on("Network.requestWillBeSent", ({ requestId, request }) => requestUrls.set(requestId, request.url));
    tab.on("Network.loadingFailed", ({ requestId, errorText, canceled }) => {
      const url = requestUrls.get(requestId);
      if (canceled || !url || !isLocalRequest(url, origin)) return;
      report({ width, kind: "load-failed", text: errorText, url });
    });
    tab.on("Fetch.requestPaused", ({ requestId, request, networkId }) => {
      if (args.values.online || isLocalRequest(request.url, origin)) {
        tab.send("Fetch.continueRequest", { requestId }).catch(() => {});
      } else {
        blocked.add(request.url);
        if (networkId) blockedIds.add(networkId);
        tab.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {});
      }
    });
    await tab.send("Network.enable");
    await tab.send("Log.enable");
    await tab.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
    await tab.send("Emulation.setDeviceMetricsOverride", {
      width,
      height: mobile ? 844 : 900,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
    });
    await tab.send("Page.navigate", { url: origin + "/" });

    // Load + picker.
    const loaded = await waitFor(tab, "!!document.querySelector('[role=radiogroup][aria-label=Model]')", 20000);
    check("load: Model radiogroup rendered", loaded);
    if (!loaded) return;
    const shown = await tab.evaluate(
      `[...document.querySelectorAll('[role=radiogroup][aria-label=Model] > *')].map((c) => c.textContent)`,
    );
    const missing = expectedLabels.filter((l) => !shown.some((t) => t.includes(l)));
    check(
      `picker lists all ${expectedLabels.length} active models`,
      missing.length === 0 && shown.length === expectedLabels.length,
      missing.length ? `missing ${missing.join(", ")}` : `${shown.length} cards`,
    );
    await checkAllInDelta("initial");
    check(
      "comparison sorted by Total over term ascending",
      (await sortState()) === "Total over term ascending",
      String(await sortState()),
    );
    shots.push(await screenshot(tab, path.join(outDir, `${width}-initial.png`)));
    const initialSig = await tab.evaluate(SIGNATURE);
    const initialRadio = await tab.evaluate(`${RADIOS}.findIndex((r) => r.checked)`);
    const initialDown = await tab.evaluate(`document.querySelector('input[aria-label=Downpayment]').value`);

    // Presets via hotkeys.
    await key(tab, "3");
    const fullSig = await waitFor(tab, `(${SIGNATURE}) !== ${JSON.stringify(initialSig)} && (${SIGNATURE})`);
    check("key 3 applies the full preset (selection changes)", fullSig);
    shots.push(await screenshot(tab, path.join(outDir, `${width}-full.png`)));
    await key(tab, "1");
    check(
      "key 1 restores the required preset",
      await waitFor(tab, `(${SIGNATURE}) === ${JSON.stringify(initialSig)}`),
    );

    // Option checkbox.
    const toggled = await tab.evaluate(`(() => {
      const all = [...document.querySelectorAll('input[type=checkbox]')];
      const i = all.findIndex((c) => !c.disabled && !c.checked);
      if (i < 0) return -1;
      all[i].click();
      return i;
    })()`);
    check(
      "first enabled option checkbox toggles on",
      toggled >= 0 &&
        (await waitFor(tab, `document.querySelectorAll('input[type=checkbox]')[${toggled}].checked`)),
      toggled < 0 ? "no enabled unchecked checkbox" : undefined,
    );

    // Option group <select> (values are option ids "<carId>#<key>").
    const picked = await tab.evaluate(`(() => {
      const s = [...document.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.value.includes('#')));
      if (!s) return null;
      const o = [...s.options].find((o) => !o.disabled && o.value && o.value !== s.value);
      if (!o) return null;
      (${SET_VALUE})(s, HTMLSelectElement.prototype, o.value, 'change');
      return { label: s.getAttribute('aria-label'), value: o.value };
    })()`);
    check(
      `option group select changes${picked ? ` (${picked.label})` : ""}`,
      picked &&
        (await waitFor(
          tab,
          `[...document.querySelectorAll('select')].some((s) => s.value === ${JSON.stringify(picked.value)})`,
        )),
      picked ? undefined : "no option group select with another enabled option",
    );

    // Variant selects: the card's radio follows.
    const variantSelects = await tab.evaluate(
      `[...document.querySelectorAll('select[aria-label$=" variant"]')].map((s) => s.getAttribute('aria-label'))`,
    );
    for (const label of variantSelects) {
      const sel = `document.querySelector('select[aria-label=${JSON.stringify(label)}]')`;
      const target = await tab.evaluate(`(() => {
        const s = ${sel};
        const o = [...s.options].find((o) => o.value !== s.value);
        if (!o) return null;
        (${SET_VALUE})(s, HTMLSelectElement.prototype, o.value, 'change');
        return o.value;
      })()`);
      check(
        `"${label}" switches variant and its radio follows`,
        target &&
          (await waitFor(
            tab,
            `${sel}.value === ${JSON.stringify(target)} && ${sel}.parentElement.querySelector('input[type=radio]').checked`,
          )),
        target ? undefined : "only one variant",
      );
    }

    // Downpayment slider.
    const down = await tab.evaluate(`(() => {
      const el = document.querySelector('input[aria-label=Downpayment]');
      const v = el.value === '10' ? '15' : '10';
      (${SET_VALUE})(el, HTMLInputElement.prototype, v, 'input');
      return v;
    })()`);
    check(
      `Downpayment slider moves to ${down}%`,
      await waitFor(
        tab,
        `document.querySelector('input[aria-label=Downpayment]').value === ${JSON.stringify(down)} && document.body.innerText.includes(${JSON.stringify(down + "%")})`,
      ),
    );

    // Every model radio.
    const radioCount = await tab.evaluate(`${RADIOS}.length`);
    const failedRadios = [];
    for (let i = 0; i < radioCount; i++) {
      await tab.evaluate(`${RADIOS}[${i}].click()`);
      if (!(await waitFor(tab, `${RADIOS}[${i}].checked`))) failedRadios.push(i);
    }
    check(
      `all ${radioCount} model radios select their car`,
      radioCount === expectedLabels.length && failedRadios.length === 0,
      failedRadios.length ? `radios ${failedRadios.join(", ")} stayed unchecked` : undefined,
    );

    // TCO disclosure.
    const tcoBtn = `[...document.querySelectorAll('button[aria-expanded]')].find((b) => b.textContent.includes('Total Cost of Ownership'))`;
    await tab.evaluate(`${tcoBtn}?.scrollIntoView(), ${tcoBtn}?.click()`);
    check(
      "Total Cost of Ownership opens",
      await waitFor(
        tab,
        `(() => { const b = ${tcoBtn}; return !!b && b.getAttribute('aria-expanded') === 'true' && !document.getElementById(b.getAttribute('aria-controls')).hidden; })()`,
      ),
    );
    await checkAllInDelta("last model, TCO open");
    shots.push(await screenshot(tab, path.join(outDir, `${width}-tco.png`)));

    // Comparison sorting.
    await clickSort("Liising / kuu");
    check(
      "clicking Liising / kuu sorts it ascending",
      await waitFor(tab, `(${SORT_HEADERS}).filter((th) => th.getAttribute('aria-sort')).length === 1`) &&
        (await sortState()) === "Liising / kuu ascending",
      String(await sortState()),
    );
    await clickSort("Liising / kuu");
    await sleep(100);
    check(
      "a second click flips it to descending",
      (await sortState()) === "Liising / kuu descending",
      String(await sortState()),
    );

    // Reset.
    await key(tab, "r");
    check(
      "key R restores the default car and downpayment",
      await waitFor(
        tab,
        `${RADIOS}.findIndex((r) => r.checked) === ${initialRadio} && document.querySelector('input[aria-label=Downpayment]').value === ${JSON.stringify(initialDown)}`,
      ),
    );

    const overflow = await tab.evaluate(
      `({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth })`,
    );
    check(
      "no horizontal overflow",
      overflow.scroll <= overflow.inner,
      `scrollWidth ${overflow.scroll}, innerWidth ${overflow.inner}`,
    );
  } finally {
    await tab.close();
  }
}

// --- Main ------------------------------------------------------------------------

let chrome;
let exitCode = 1;
console.error(`smoke: ${origin} serving ${distDir}; screenshots in ${outDir}`);
try {
  chrome = await launchChrome(chromePath, { profilePrefix: "car-lease-smoke-chrome-", windowSize: "1440,900" });
  await Promise.race([
    (async () => {
      for (const width of SMOKE_WIDTHS) await runWidth(chrome.port, width);
    })(),
    sleep(timeoutSec * 1000).then(() => {
      throw new Error(`timed out after ${timeoutSec} s`);
    }),
  ]);
  const verdict = smokeVerdict(checks, problems, { warnings: warnings.length, blocked: blocked.size });
  for (const w of warnings) console.log(`WARN ${w.width} console.warn: ${w.text}`);
  for (const u of blocked) console.log(`BLOCKED external ${u}`);
  for (const line of verdict.lines) console.log(line);
  exitCode = verdict.exitCode;
} catch (e) {
  console.log(`FAIL smoke: ${e.message}`);
  exitCode = 1;
} finally {
  await writeFile(
    path.join(outDir, "report.json"),
    JSON.stringify({ origin, checks, problems, warnings, blocked: [...blocked], screenshots: shots }, null, 2) + "\n",
  );
  if (chrome) await chrome.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
}
console.log(`screenshots + report.json: ${outDir}`);
process.exit(exitCode);
