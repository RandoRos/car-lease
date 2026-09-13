# Car Lease Configurator

Single-page browser app that lets a buyer configure a car, tweak lease terms, and compare monthly cost across models — with Estonia's Mootorsõidukimaks (motor vehicle tax) baked in. UI copy is a deliberate Estonian/English mix (Mootorsõidukimaks, Aastamaks, veljed, värv, pakett, Sisaldub, …). Keep that mix when adding new copy.

## Running it

- Open [index.html](index.html) directly in a browser (works from `file://`) or serve the folder statically. No build, no npm, no test suite.
- Only entry point is `index.html`. There used to be a `configurator.html` monolithic version — it's deleted; if you see references to it anywhere, they're stale.

## Architecture

Vanilla JS, no bundler, no ES modules. Every file is an IIFE that attaches to a single global namespace:

```js
(function (CL) {
  CL.lib.foo = ...;
})(window.CarLease);
```

`window.CarLease` is initialized in [js/namespace.js](js/namespace.js) with `.data`, `.lib`, `.components`, `.state` sub-namespaces. `.app` is added later by [js/app.js](js/app.js) for the `imageError` hook that inline `<img onerror>` handlers need.

### Load order (matters — no imports)

[index.html](index.html) loads scripts in this exact order:

1. `js/namespace.js`
2. `js/data/*.js` — `fuels`, `tax`, `options`, `presets`, `cars`
3. `js/lib/*.js` — `format`, `tax`, `options`, `pricing`
4. `js/state.js`
5. `js/components/*.js`
6. `js/app.js` — mounts + wires delegation

Adding a new file? Insert its `<script>` tag in the right layer or the namespace member won't exist yet.

### Rendering model

- Tiny store in [js/state.js](js/state.js) with `get() / set(patch) / subscribe(fn)`. `set()` shallow-merges and notifies. `subscribe()` fires once with current state so mount and hydrate stay symmetric.
- Root layout mounted once in [js/app.js:8-29](js/app.js#L8-L29). `rerender(state)` swaps `.innerHTML` on region divs for every state change **except** `region-lease-params`, which is rendered ONCE at mount and gets its display-only spans (`[data-live=...]`) patched in place by `updateLeaseParams()`. That's deliberate — reinnerHTML'ing a slider mid-drag loses pointer capture.
- Templates return HTML strings. Always escape untrusted values with `CL.lib.esc()`.
- Event handling is delegated on `#app`: components emit `data-action="..."` attributes, [app.js:43-99](js/app.js#L43-L99) dispatches them into `CL.state.*` mutators. Global hotkeys: `1`/`2`/`3` apply presets, `R` resets everything.

## Data model

### Cars ([js/data/cars.js](js/data/cars.js))

Each car:

```js
{
  id, brand, name,
  basePrice, discount,
  powertrain: "ice" | "phev" | "ev",   // controls mass tax threshold
  fuel: "petrol" | "diesel" | "phev" | "electric",  // controls fuel badge
  co2, mass, powerKw,
  cropWidth?, cropAnchor?,             // preview image cropping — see below
  images: { required, recommended, full },
  options: [ ... ],
}
```

Every option gets a stable `id = "<carId>#<index>"` assigned at load time (bottom of `cars.js`) so state can track selections as `Set<string>` instead of by reference. **Reordering options in a car's array invalidates their ids** — fine here (no persistence), just be aware.

Preview image cropping: three per-car fields drive the crop.
- `cropWidth` — number (percent) or CSS width string. >100 zooms in and crops overflow.
- `cropAnchor` — controls what's cropped: `"left"` (default) trims from the right (BMW CoSy shots); `"center"` centers the img on the container so trim is symmetric (Tesla studio shots at high zoom); any other CSS `object-position` value works as-is.
- The image src itself is per-preset (`images.required | .recommended | .full`) — there is intentionally no per-paint image switch; the preview stays the same across paint dropdown picks.

### Options

Each option:

```js
{
  name, price,
  group?,       // mutually-exclusive dropdown group id (e.g. "paint", "rims", "mbPackage", "teslaVersion")
  required?,    // dealer-required — always on, not toggleable, no "none" in group dropdown
  recommended?, // included by the "recommended" preset
  contains?,    // ["Other option name", ...] — bundled; those options render as "Sisaldub: <this one>" and don't double-charge
  description?,
  section?,     // explicit override (rarely needed)
}
```

`paintOptions({ exclude?, required? })` in `cars.js` is a factory for the standard 3-tier paint group. Pass `required: true` to force Custom metallic as the dealer floor.

### Groups & sections ([js/data/options.js](js/data/options.js))

- `groupLabels[groupId]` — heading shown for the dropdown (e.g. `mbPackage → "Varustuspakett"`).
- `groupDefaultLabels[groupId]` — "none selected" entry text (e.g. `paint → "Default (white)"`).
- `optionSections` — buckets rows into Värv & veljed / Paketid / Lisavarustus. A row lands in the first section whose `groups` list includes its group id, or whose `match(option)` regex hits the name (Paketid catches anything matching `/pakett|package/i`).

**When adding a new group**: register its label + default label AND add it to a section's `groups: [...]` array, or the dropdown ends up in the catch-all extras section.

### Presets ([js/data/presets.js](js/data/presets.js))

Three presets, all applied via the same `optionsForPreset()` filter:
- `required` — only locked options (`required` OR `price === 0`).
- `recommended` — required + `recommended: true`.
- `full` — everything, `groupPick: "last"` so it picks the top-tier item in each group.

### Tax ([js/data/tax.js](js/data/tax.js), [js/lib/tax.js](js/lib/tax.js))

Estonia motor vehicle tax, verified against the official calculators (X3 30e PHEV annual €223.28; X3 M50 registration €3125):

- Registration fee (§190²²) — one-off, **financed with the car** — CO2 charged from the first gram + kg-over-threshold, capped at €2000.
- Annual tax (§12) — recurring, shown separately — CO2 exempt below 117 g/km + kg-over-threshold, capped at €400.

Mass threshold is powertrain-dependent: `ice: 2000kg, phev: 2200kg, ev: 2400kg`.

Registration tax is included in [totalPrice()](js/lib/pricing.js#L22-L26) so it's part of the financed amount, downpayment %, and residual %. Do NOT also add it to `totalOverTerm` in [financialsFor()](js/lib/pricing.js#L51-L68) — that would double-count. Annual tax is added pro-rated to `totalOverTerm`.

Baseline (user's current deal) for delta display: `{annualTax: 245, monthlyPayment: 614}`. Bump it in `tax.js` when the reference deal changes.

## Common tasks

**Add a car**: add an object to the `cars` array in [js/data/cars.js](js/data/cars.js). Ids at the bottom of the file are re-assigned automatically. That's it — the brand section, comparison row, and financial rendering all pick it up.

**Add a mutually-exclusive group**: (1) tag options with `group: "mygroup"`; (2) register in `groupLabels` + `groupDefaultLabels` in [js/data/options.js](js/data/options.js); (3) add the group id to a section's `groups: [...]` array in the same file.

**Add a package tier that bundles other options**: use `contains: ["Option name", ...]`. Bundled options render with a green "Sisaldub: <tier>" pill and their price is excluded from the total.

**Change lease formula**: [monthlyPayment()](js/lib/pricing.js#L32-L38) — standard money-factor (`moneyFactor = interestRate / 2400`).

## Conventions

- Prices formatted with `CL.lib.formatEUR` (Estonian locale — `56 290,00 €`).
- No comments explaining WHAT the code does; do add short WHY comments when a decision is non-obvious (the existing code has good examples).
- Component render functions return HTML strings via template literals; escape all user/data values with `esc()`.
- UI text can be Estonian, English, or mixed — match the existing patterns.
- Don't introduce a build step, framework, or bundler without asking.

## Known quirks

- [cars.js:145-155](js/data/cars.js#L145-L155) — X3 M50 has two rim options named identically ("Star-spoke style 1037 M") at different prices. Likely a data typo but left alone; option ids differ so the app still works.
- [cars.js:502](js/data/cars.js#L502) — `bmw_x5_30d`'s `images.full` accidentally points at `bmw_x5_50e-full.jpg`. Fix when real X5 30d artwork exists.
- Image references like `images/tesla_model_y-*.jpg` don't exist on disk yet; the panel falls back to the styled "Image coming soon" placeholder via `onerror` → `CL.app.imageError`.
