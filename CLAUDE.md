# Car Lease Configurator

Single-page browser app that lets a buyer configure a car, tweak lease terms, and compare monthly cost across models — with Estonia's Mootorsõidukimaks (motor vehicle tax) baked in. UI copy is a deliberate Estonian/English mix (Mootorsõidukimaks, Aastamaks, veljed, värv, pakett, Sisaldub, …). Keep that mix when adding new copy.

## Stack

- **Vite 6** + **React 19** + **TypeScript** (strict), **Tailwind CSS v4** (via `@tailwindcss/vite`), **Vitest** for unit tests. **React Compiler 1.0** (`babel-plugin-react-compiler`) auto-memoizes at build time — do NOT hand-write `useMemo`/`useCallback`/`React.memo`; let the compiler do it.
- pnpm/npm — the repo uses npm (`package-lock.json`). Node ≥ 22.12, declared in `package.json` `engines.node` (`>=22.12`). Vite 6 itself accepts Node 18/20/22; the 22.12 floor comes from `@vitejs/plugin-react` 5 (`^20.19.0 || >=22.12.0`), and Node 20 is dropped because it is EOL and Vercel no longer offers it.
- No backend, no DB. The only runtime network call is a client-side EURIBOR fetch to the ECB (see below). The build is a fully static `dist/` — Vercel auto-detects the Vite preset (build `npm run build`, output `dist/`), no `vercel.json` needed.

> This was ported from a vanilla, no-build IIFE app (`window.CarLease` namespace, string-template `innerHTML` rendering). That version is gone. If you see references to `window.CarLease`, `js/lib/*`, `configurator.html`, or `legacy.html`, they're stale.

## Running it

- `npm install`, then `npm run dev` (Vite dev server). It no longer opens from `file://` — it needs the dev server or a built `dist/`.
- `npm run build` → typecheck (`tsc -b`) + Vite build to `dist/`. `npm run preview` serves the build.
- `npm test` → Vitest (unit tests for the domain layer). `npm run typecheck` → `tsc -b --noEmit`.
- `npm run bmw:ee -- <configure.bmw.ee link> …` → dev-only, **on the owner's request only**, never in CI/tests/app: reads configurator summaries (codes, EE prices, totals, images) one page at a time, max 25 per run. See the add-car skill.
- `npm run images:fetch [-- --force]` → downloads car preview images from `imageSources` into `public/images/cars/` (see "Car images" below). Only needed when adding or changing an image; the files are committed.

## Layout

```
index.html            Vite entry (mounts #root)
scripts/
  fetch-images.mjs    npm run images:fetch — IO glue around domain/imageFiles.ts
  bmw-ee-config.mjs   npm run bmw:ee — dev-only configure.bmw.ee reader (Chrome over CDP), IO glue around domain/bmwEeSummary.ts
public/images/cars/<carId>/<preset>.<ext>   Downloaded preview images (committed; <modelId>/ for model-level images)
src/
  main.tsx            React root + imports index.css
  index.css           Tailwind v4 entry (@import "tailwindcss") + fonts + scrollbar
  App.tsx             Layout: <StoreProvider> wrapping all regions
  store/
    store.tsx         useReducer + Context store, hooks, EURIBOR refresh, hotkeys
  domain/             PURE logic + typed data (no React) — unit-tested
    types.ts          All data contracts (Car, CarOption, TaxRule, Preset, …)
    tax.ts            Marginal CO2 brackets + powertrain mass thresholds
    taxConfig.ts      Estonia tax constants (registration + annual)
    pricing.ts        Lease math (money-factor), financialsFor()
    options.ts        Preset selection, effective option totals, activePreset
    rules.ts          Option rules (#36): fitted set, effectivePrice, availability, normalizeSelection, applyToggle/applyGroupPick, notice text
    optionState.ts    Per-option display state for the panel (effective price, Est., hint, disabled reason)
    priceConvert.ts   deToEe(): BMW.de price → EE estimate (19% → 24% VAT, up to 10 €)
    bmwEeSummary.ts   Pure parser/report for configure.bmw.ee summary pages (used by bmw:ee)
    sections.ts       Option group labels + section bucketing (rows)
    format.ts         Estonian EUR / delta formatting
    fuels.ts          Fuel badge labels + inline SVG icons
    presets.ts        required / recommended / full
    insurance.ts      MTPL (annual) + kasko (monthly / offers avg) → combined
    rates.ts          euribor3m + effectiveInterestRate()
    ratesFetch.ts     ECB live fetch (cached in localStorage)
    currentCar.ts     "What I pay today" baseline for TCO + deltas
    cars.ts           Ordered model list (catalogueModels) → expandModel → cars / activeCars
    models.ts         Variant grouping (brand + model) + option carry-over between variants
    imageFiles.ts     Pure helpers for images:fetch + image rules (paths, magic bytes, plan)
    catalogue/        The car data, one file per model
      <brand>/<modelId>.ts  One defineModel({…}) each: keyed options + variants[] (bmw/, mercedes-benz/, tesla/, polestar/)
      shared.ts       RawModel / RawVariant / ModelOption / VariantOverride types, defineModel(), paintOptions()
      expand.ts       Pure expandModel(model) → Car[] (overrides, model-level defaults, key → id)
      _template.ts    Every model / variant / option field with unit + where to find it (not imported)
      validate.ts     Pure validateModels(models, ctx) + validateCatalogue(cars, ctx) — catalogue rules
      __fixtures__/   Pinned car order + option id→name pairs
    __fixtures__/     Main-branch preset prices (pre-#36 guard) + trimmed configurator summaries
    *.test.ts         Vitest suites (tax, pricing, insurance, options, rules, rates, catalogue, bmwI3, …)
  components/         One .tsx per UI region (JSX)
    ui/               Local presentational primitives (no deps, no Radix)
      cn.ts           Tiny className joiner
      Button.tsx      pill (active/idle, sm/md) + outline variants
      Badge.tsx       Pill labels — tone: green/amber/amberSoft/blue/purple/gray/red
      Field.tsx       Slider label + control + hint wrapper (density default/compact)
      Select.tsx      Styled <select> (size md/sm)
      Panel.tsx       Section card + step heading (Panel), and CollapsiblePanel (TCO)
      LiftCard.tsx    Selectable lift-on-hover card (density default/compact)
      Notice.tsx      Sentence-length dismissible notice with a persistent aria-live region (option swaps)
```

### Architecture

- **`src/domain/` is pure and React-free** — plain TS functions + typed data. It's the app's value and the unit-tested part (`tax.test.ts`, `pricing.test.ts`, `catalogue.test.ts`, …). Prefer adding logic here, not in components.
- **`src/components/` is the view** — each region is a component that reads state via `useStore()` and renders JSX. JSX escapes text by default, so there's no manual `esc()` anymore.
- **`src/components/ui/` holds local presentational primitives** — `Button` (pill/outline), `Badge` (tone-based pill labels), `Field` (slider label+control+hint), `Select`, `Panel` / `CollapsiblePanel` (section card + heading), `LiftCard`, and the `cn()` joiner. Plain local components, **no Radix / shadcn / runtime deps**. Reuse these for any new button, pill label, or labelled control instead of hand-rolling Tailwind class strings; add a tone/variant here rather than a one-off className. (shadcn was considered and deliberately skipped — the app has ~5 reusable primitives and doesn't warrant the Radix footprint.)
- **`src/store/store.tsx` is the single store** — a `useReducer` behind **two** contexts: `StateContext` (changes every update) and `DispatchContext` (stable, never changes). Hooks: `useAppState()` for readers, `useDispatch()` for dispatch-only components (buttons — they never re-render on state changes), and `useStore()` = both, for components that need each. The reducer owns every state transition; components dispatch typed `Action`s (`selectCar`, `applyPreset`, `toggleOption`, `setGroupOption`, `dismissNotice`, `setParam`, `reset`, …). Helpers `selectedCar(state)` / `selectedOptions(state)` derive the current car and its selected options. Prefer `useDispatch()` alone in pure-button components (Header, ModelPicker's cards) so they don't subscribe to state.

### State shape (`AppState`)

`selectedCarId`, `selectedOptionIds: Set<string>`, `comparePreset`, `failedImages`, `downpaymentPercent`, `interestRate`, `residualPercent`, `leaseTerm`, `ratesVersion` (bumped when the live EURIBOR changes so rate-dependent views re-derive), `currentCar` (the user-editable baseline, see below), and `selectionNotice` (`{ carId, change } | null`: what the last option or car change took out because of an option rule; shown as the swap notice, cleared by the next option/preset/car/reset action or `dismissNotice`).

- Global hotkeys live in a `StoreProvider` effect: `1`/`2`/`3` apply presets, `R` resets the configuration. `reset` (R and the Header button) **keeps `currentCar`**; only the baseline form's own Reset (`resetBaseline`) restores the defaults. Guarded so typing in an input / dragging a range doesn't hijack keys.
- Selecting a car snaps `interestRate` to that car's `effectiveInterestRate` (dealer spread + EURIBOR); the interest slider is still a free what-if override, and a "Reset to live" affordance shows when the value diverges.
- Sliders are **controlled inputs**. React keeps their DOM nodes across renders, so the old vanilla "render-once + patch `[data-live]` spans" hack (which existed only to preserve pointer capture mid-drag) is unnecessary — don't reintroduce it.

## Data model

### Cars (`src/domain/catalogue/`, `src/domain/cars.ts`)

The catalogue unit is the **model** (#35). Each model lives in its own file, `src/domain/catalogue/<brand>/<modelId>.ts` (brand folder = brand lowercased, spaces → `-`), as `export default defineModel({ id, brand, model?, options: { <key>: {…} }, variants: [{…}, …] })`. The model holds the shared, keyed option list; each `variants[]` entry is one car (engine/trim) with its own numbers and only the ways its options differ. A car without other engines is a single-variant model (and leaves `model` unset). `cars.ts` imports the model files into an **explicit ordered list**, `catalogueModels`, and runs `expandModel()` (`catalogue/expand.ts`, pure) on each: car order = model order, then `variants[]` order. That order drives the model picker, brand sections and the default car (`activeCars[0]`, currently `ix3_40`, the owner's choice on #35). Pricing, tax, insurance, rates, presets and the UI only ever see the expanded `Car[]`. Model files import only `catalogue/shared.ts` (types, `defineModel`, `paintOptions`), never `cars.ts`, to avoid an import cycle. `defineModel` is an identity function whose generic makes a typo in an override key or a `contains` key a type error.

Option ids are `"<carId>#<key>"`, where the key is the option's key in the model file (`expandModel` stamps `id` and `key` on each `CarOption`), so state can track selections as `Set<string>`. Keys are lowerCamelCase ASCII (`^[a-z][A-Za-z0-9]*$`, never integer-like, because JS lists integer keys first and that would break the display order), named after the option (`mSportPro`, `rims21Style1037`). **Reordering or inserting options is safe; renaming or deleting a key changes ids.** `catalogue.test.ts` pins every existing option id → name (`catalogue/__fixtures__/optionIds.ts`) and the car order, so a renamed key fails the test; new options and new cars don't need a fixture change. **#3 (URL state) must encode option keys/ids, not list indices**: they are the stable part.

**Per-variant overrides** (a variant's `options: { <key>: override }`): `"required"` (dealer-required on this variant), `"included"` (standard on this variant: price 0, `standard: true`, "Standard" badge, locked on through the existing `price === 0` rule), `"unavailable"` (not emitted for this variant, and dropped from other options' `contains`), or `{ price?, required?, included?, recommended?, description? }` (each defined field replaces the model value; `required: false` un-requires). `name`, `group`, `code`, `section` and `contains` can't be overridden: a key is one option across the model. **Model-level defaults:** `baseRate`, `mtpl`, `kasko`/`kaskoOffers`, `cropWidth`, `cropAnchor`, `images`/`imageSources` and `source` may sit on the model; a variant value replaces the model value wholesale. `kasko`/`kaskoOffers` and `images`/`imageSources` move as pairs (a variant setting either takes both from the variant). Model-level images live in `/images/cars/<modelId>/` (`Car.imageDir`); today every car keeps its images on the variant.

**Validation (`catalogue/validate.ts`, run by `catalogue.test.ts`).** `validateModels(catalogueModels, { modelFiles })` checks the model files as written: model id format and brand, at least one variant, `model` set when there are 2+ (`model-shape`); model ids unique and not another model's car id (`unique-model-id`); brand + `model` in one file only (`unique-model-name`); option key format (`option-key-format`); override keys exist (`override-key-exists`); override values are a known string or allowed fields with price ≥ 0 (`override-format`); `included` not combined with `required: true` or a price (`override-conflict`); `contains` keys exist and aren't the option itself (`contains-exists`); a model's variants are all ev or none are (`model-ev-mix`); every model file is in `catalogueModels` and named `<brand>/<modelId>.ts` (`catalogue-files`). Problems carry the model id in `carId` and a path like `variants[1].options.rims19`. `validateCatalogue(cars, ctx)` then checks every expanded car (disabled ones too) for: unique car ids; required fields and enum values; ranges (`co2 ≥ 0`, `mass` 1000–4000 kg, `basePrice > 0`, `powerKw > 0`, `0 ≤ discount < basePrice`, option prices / `mtpl` / `kasko` / `kaskoOffers` ≥ 0, `baseRate` 0–10); `contains` ids exist on the same car; groups registered in `sections.ts`; at most one `required` per group (per variant, after overrides); `images.*` are local paths, never `http(s)` URLs; local `/images/…` paths exist in `public/`; every `imageSources[preset]` has `images[preset] = /images/cars/<imageDir ?? carId>/<preset>.<jpg|png|webp|avif>` (disabled cars may leave `images` unset), and a file under `/images/cars/` has an `imageSources` URL; no image URL shared between two cars outside one image folder; `source` / `imageSources` format; option ids are `<carId>#<key>` and unique; `ev ⇒ co2 === 0`; powertrain↔fuel pairing (ev↔electric, phev↔phev, ice↔petrol|diesel). Option names may repeat within a car (the old `unique-option-name` rule went with #35; ids no longer depend on names). Known data problems that need owner values sit in `KNOWN_ISSUES` in the test (shown as todos); a stale entry fails, so remove it in the PR that fixes the data. Never invent a value to clear one.

**Where the figures come from.** `catalogue/_template.ts` documents every field. `mass` is **täismass** (maximum/gross laden mass), not tühimass or curb weight: both Estonian taxes use it (MSMS § 12, LS § 190²²; defined in LS § 2 p 89). `co2` is WLTP combined g/km; prices are € incl. VAT.

Each car (see `Car` in `types.ts`):

```ts
{
  id, brand, name,
  model?,                              // "BMW X3": from the model file; variants share one picker card (see Models below)
  basePrice, discount,
  powertrain: "ice" | "phev" | "ev",   // controls mass tax threshold
  fuel: "petrol" | "diesel" | "phev" | "electric",  // controls fuel badge
  co2, mass, powerKw,
  baseRate?,                           // dealer interest spread (percent)
  mtpl?,                               // MTPL — ANNUAL € — manual, default 0
  kasko?, kaskoOffers?,                // kasko — MONTHLY € (single or offers[])
  cropWidth?, cropAnchor?,             // preview image cropping — see below
  images?: { required, recommended, full },
  imageSources?: { required?, recommended?, full? }, // original configurator image URLs (https); images:fetch downloads these
  source?: { url, retrieved: "YYYY-MM-DD", note? }, // where the figures were read, and when
  imageDir?,                           // set by expandModel when images come from the model
  options?: [ ... ],                   // CarOption[], ids "<carId>#<key>"
}
```

**Insurance unit model — read this before touching mtpl/kasko.** The two are billed differently, so they're stored in different units and combined via `domain/insurance.ts` (the single source of truth — never sum them inline):
- **`mtpl`** (Liikluskindlustus, mandatory liability) is **annual €** (billed 6-monthly/yearly, cheaper that way).
- **`kasko`** (comprehensive) is **MONTHLY €**. Set `kaskoOffers: number[]` instead to hold several monthly quotes — the app uses their **average** as the monthly kasko (shown as "avg of N"). `kaskoOffers` overrides `kasko` when present.
- **Combined insurance** = `mtpl + kaskoMonthly × 12`, always ANNUAL for `insurance` / `totalOverTerm`. Use `insuranceFor(car)` / `insuranceForCurrent(c)` — they return `{ mtplAnnual, kaskoMonthly, kaskoAnnual, annual, monthly }`.

Both default to 0; shown in the Kindlustus block (kasko as €/mo, insurance as €/yr) and the comparison Insurance column, and added annually to `totalOverTerm`. (Historical note: kasko values were once mislabeled `€/yr` and pro-rated as annual, understating insurance ~12× — `insurance.ts` + its tests fixed that; don't reintroduce raw `mtpl + kasko` sums.)

`baseRate` (percent) is the dealer's fixed spread on top of EURIBOR (Tesla ~1.39, BMW/Merc ~1.99). The **effective interest rate** is `baseRate + rates.euribor3m`, via `effectiveInterestRate(car)` in `rates.ts`.

### Models and variants (`src/domain/models.ts`)

The variants of one model file share its `model` string, and cars with the same `brand` + `model` are engine/trim variants of one model (#8; `unique-model-name` keeps that equal to "same model file"). Each variant stays a full `Car`, so tax, insurance, rates and options stay per variant. Single-variant models leave `model` unset and are standalone. Today `bmw/x3.ts` (`x3_m50` + `x3_30e`, both disabled) and `bmw/i3.ts` (`i3_40` + `i3_50`, both active) have two variants; the BMW i3 is the only card with a variant dropdown. Adding an engine variant = adding one `variants[]` entry to the model file.

- **Grouping rule (owner):** fully electric cars are never grouped with ICE/PHEV variants; the iX3 is its own model, not an X3. `catalogue.test.ts` enforces it (`model-ev-mix`).
- `modelsFor(activeCars)` drops disabled cars. A model sits at its first active variant's position in `cars.ts`. Variants are ordered cheapest first by `basePrice − discount`, and ties keep catalogue order. `modelsByBrand` pulls brands together at first appearance. `variantLabel` strips the model prefix from the name (`"BMW X3 M50"` → `"M50"`), so start variant names with the `model` string.
- **Picker:** a model with 2+ active variants renders a `ModelCard`. Its radio selects the shown variant: the selected car if it is in the model, otherwise the cheapest. A `ui/Select` outside the radio's `<label>` switches variant through `useTransitionDispatch` (a separate Tab stop, on multi-variant cards only). Single-variant models render the plain `Card`.
- **Switching variant keeps choices.** `selectCar` calls `selectionAfterCarSwitch`: for a sibling variant, `carryOverSelection` starts from the target's required preset and carries the user's own choices **by option key** (names play no part). Options locked on the old variant (required or €0) aren't carried. A key locked on the target (required, or `"included"` there) is already on. A key the target doesn't list (`"unavailable"` there) is dropped. A grouped choice replaces the target's required pick in that group. A key bundled by a selected tier on the target stays selected and isn't charged (`containedByMap`). Any other switch, including re-selecting the same car, resets to the required preset. Comparison-row clicks go through the same action.
- The comparison table keeps one row per variant and prefixes the caption with the model.

Preview image cropping: `cropWidth` (number percent or CSS width; >100 zooms/crops) and `cropAnchor` (`"left"` default trims right; `"center"` centers the img so trim is symmetric; any CSS `object-position` works). The `src` is per-preset (`images.required | .recommended | .full`) — intentionally no per-paint image switch.

### Options

```ts
// In the model file: options: { <key>: ModelOption }
{
  name, price,
  code?,        // manufacturer option code (BMW SA-Nr. "337"), not shown in the UI
  group?,       // mutually-exclusive dropdown group id ("paint","rims","mbPackage","teslaVersion")
  required?,    // dealer-required — always on, not toggleable, no "none" in the group dropdown
  recommended?, // included by the "recommended" preset
  contains?,    // ["otherKey", ...] — bundled; render "Sisaldub: <tier>", don't double-charge
  description?,
  section?,     // explicit section override (rarely needed)
  // Rules (#36), all keys of the same model:
  priceSource?, // "ee-config" | "ee-offer" | "de-converted" ("Est." badge); unset = pre-#36, shown exact
  priceWith?,   // { mSport: 110 } or { mSport: { price, priceSource } } — price while that option is fitted; lowest wins
  includedWith?,// ["mSportPro"] — free while fitted, still the user's choice (not auto-fitted)
  requires?,    // ["a","b"] = any one; [["a","b"],["c"]] = one of each ("Nur in Verbindung mit")
  excludes?,    // ["a"] — can't be fitted together, checked both ways ("Nicht in Verbindung mit")
  hidden?,      // true — curation: hidden on every variant, key/id kept reserved
}
// Expanded CarOption adds: id "<carId>#<key>", key, standard? (variant "included"),
// and contains / includedWith / excludes hold ids, requires is id[][] (clauses),
// priceWith is { id, price, priceSource? }[].
```
**Option rules (`src/domain/rules.ts`).** *Selected* = `state.selectedOptionIds`; *fitted* = selected + the `contains` of selected tiers, minus contents replaced by a same-group pick (user's rims replace the package rims) and contents that clash with a selected option or lose a requirement (bundled options always yield, so results don't depend on pick order). `effectivePrice`: bundled 0 > `includedWith` fitted 0 > lowest matching `priceWith` > `price`. `availability`: disabled ("Nõuab: …" / "Ei sobi: …") when a `requires` clause isn't fitted or it clashes with a **dealer-required** option; a clash with the user's own picks swaps them out instead. `normalizeSelection` repairs any selection (priority dealer-required > the option just picked > other selected > €0 defaults; one pick per group; required floor; excludes; requires cascades; an emptied group gets its first compatible €0 option back). Every option action, preset, carry-over and total goes through it. A car without rule fields and without grouped €0 options behaves exactly as before #36; `pricing.test.ts` pins every such car against main's numbers (`__fixtures__/mainPrices.ts`).

`paintOptions({ exclude?, required? })` in `catalogue/shared.ts` is the standard 3-tier paint group factory, returning keyed options (`customMetallic`, `individual`, `frozenMatt`) to spread into a model's `options`. Pass `required: true` to force Custom metallic as the dealer floor; `exclude` takes keys. To drop or require a finish on one variant only, override it there.

The group `<Select>` and the `setGroupOption` action use option **ids**, so two same-named options in one group stay selectable. The X3 M50's two `21" … Star-spoke style 1037 M` rims are `rims21Style1037` (1260 €) and `rims21Style1037Alt` (1779 €).

### Groups & sections (`src/domain/sections.ts`)

- `groupLabels[groupId]` — dropdown heading (e.g. `mbPackage → "Varustuspakett"`).
- `groupDefaultLabels[groupId]` — "none selected" text (e.g. `paint → "Default (white)"`). The "none" entry is hidden when the group has a €0/standard option or a fitted bundled default; those are listed by name. `steeringWheel` ("Rool") and `seats` ("Istmed") were added for the BMW i3 (#36).
- `optionSections` — buckets rows into Värv & veljed / Paketid / Lisavarustus. A row lands in the first section whose `groups` includes its group id, or whose `match(option)` regex hits the name (Paketid catches `/pakett|package/i`). `optionSectionRows(car)` builds the rendered section→rows structure.

**Adding a new group**: (1) tag options with `group: "mygroup"`; (2) register its label + default label in `sections.ts`; (3) add the group id to a section's `groups: [...]`, or it falls into the catch-all extras section.

### Presets (`src/domain/presets.ts`)

- `required` — only locked options (`required` OR `price === 0`).
- `recommended` — required + `recommended: true`.
- `full` — everything, `groupPick: "last"` (top-tier item per group).

`optionsForPreset` takes these candidates (first or last per group) and runs `normalizeSelection`, so a preset is always valid under the option rules; with `groupPick: "last"`, a group whose top item had to go gets the highest item that fits without removing anything. `preset-valid` in `catalogue.test.ts` checks every car × preset.

### Tax (`src/domain/taxConfig.ts`, `src/domain/tax.ts`)

Estonia motor vehicle tax, M1 passenger cars:

- Registration fee (LS §190²²) — one-off, **financed with the car** — CO2 charged from the first gram + kg-over-threshold, mass part capped at €2000 (ICE/PHEV) or €2200 (EV, lg 8).
- Annual tax (MSMS §12) — recurring, shown separately — CO2 exempt below 117 g/km + kg-over-threshold, mass part capped at €400 (ICE/PHEV) or €440 (EV, lg 8).

Mass threshold is powertrain-dependent: `ice: 2000kg, phev: 2200kg, ev: 2400kg`. `computeTaxFor(car, rule)` = `base + marginal CO2 brackets + capped €/kg over threshold`. `MassConfig.cap` is either one number or a `Record<Powertrain, number>`; `massAmount()` resolves it per car.

Registration tax is included in `totalPrice()` (`pricing.ts`) so it's part of the financed amount, downpayment %, and residual %. Do **NOT** also add it to `totalOverTerm` in `financialsFor()` — that double-counts. Annual tax is added pro-rated to `totalOverTerm`.

**Verified**: X3 M50 registration = **€3125** (pinned in `tax.test.ts`). ⚠️ **Known discrepancy**: X3 30e (phev, 65 g/km, 2710 kg) annual computes to **€254** from the current config, but the official Estonian calculator cites **€223.28**. The registration figure validates the formula, so the annual PHEV path looks off in the data — pinned as current behavior in `tax.test.ts` with a NOTE; revisit the annual mass rate/threshold separately rather than fudging the math (which would break the correct 3125).

### Rates & the ECB fetch (`src/domain/rates.ts`, `ratesFetch.ts`)

`rates.euribor3m` starts from a hardcoded value; `refreshEuribor()` overwrites it live from the ECB Statistical Data Warehouse on load, cached in `localStorage` for 12h under `carlease:euribor3m`. On failure (CORS, offline, series change) the hardcoded value stays and `rates.euribor3mSource` reads `"hardcoded (fetch failed)"`; the caption under the interest slider shows source + observation month so you can tell live from stale.

The store fires the refresh in a `StoreProvider` effect and dispatches `ratesChanged` when the value moves, which re-derives the current car's interest rate.

> **The ECB series is MONTHLY** (`FM/M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA`). The daily series (`.D.`) was retired and now 404s. Monthly publishes a month-old average (e.g. today shows ~2.51 while the live daily fixing is ~2.6) — acceptable for a personal calculator, and the slider is a free override anyway. For the live daily rate you'd need a Vercel serverless `/api/euribor` proxy (deliberately not built — keeps the app fully static).

### Baseline / current car (`src/domain/currentCar.ts`, `src/domain/baseline.ts`)

`defaultCurrentCar` in `currentCar.ts` holds the default "what I pay today" record (lease payment, tax, MTPL, kasko, fuel, maintenance, other). The live value is `state.currentCar`: seeded from the defaults, edited in the TCO Current card (`BaselineForm.tsx`, actions `setBaselineField` / `resetBaseline`), and read by the TCO section, the Financial Summary deltas and the mobile bar. Never import the defaults for display; read `state.currentCar`.

- Units: `mtpl` ANNUAL €, `kasko` MONTHLY €, `annualTax` €/yr, everything else €/mo. Combine insurance via `insuranceForCurrent()`. `label` is fixed and not editable.
- Persisted in `localStorage` under `carlease:currentCar` as `{"v":1,"currentCar":{...}}` (no `label`). The store does the IO (`loadBaseline`/`saveBaseline` in `store.tsx`, errors ignored); parsing and validation are pure in `baseline.ts` (`parseAmount` accepts `57,1` or `57.1`, rejects negative/non-numeric/exponent input; no maximum). A missing/invalid blob or unknown `v` gives the defaults, invalid fields fall back one by one. Defaults are not stored (the key is removed), and the hydrated value is never written back on load. A unit or shape change must bump `BASELINE_VERSION` and add a migration.
- The baseline is deliberately not part of any shareable/URL state: it's personal data.

## Total Cost of Ownership (`src/components/Tco.tsx`)

A `CollapsiblePanel`, closed by default, whose heading always shows the configured monthly total and its delta. Inside: two cards side-by-side — configured car vs current car — both per-month and per-year with a delta. Configured side sums `lease monthly + (annualTax + insuranceFor(car).annual)/12`; current side (`computeCurrent(state.currentCar)`) adds explicit `fuelPerMonth`, `maintenancePerMonth`, `otherPerMonth`. The Current card hosts the collapsed `BaselineForm`. Fuel/maintenance aren't modelled per-configured-car — add fields to the car object and extend `computeConfigured` if you want them.

## Common tasks

**Add a car (new model)**: copy `src/domain/catalogue/_template.ts` to `src/domain/catalogue/<brand>/<modelId>.ts`, make it `export default defineModel({…})`, fill it from the official configurator (incl. `source`), and add its import to `catalogueModels` in `src/domain/cars.ts` where it should appear. Ids come from the option keys. The brand section, comparison row, and financials all pick it up; `catalogue.test.ts` validates it.

**Add an engine variant**: add one entry to that model file's `variants[]` with its numbers, `source`, and only the options that differ (`"required"` / `"included"` / `"unavailable"` / `{ price, … }`). See `.kiro/skills/add-car/SKILL.md`.

**Add kasko quotes**: set `kaskoOffers: [82, 89, 96]` (MONTHLY €) on the car — the app averages them and shows "avg of N". For a single quote use `kasko: 89` (also monthly). MTPL stays annual. See `src/domain/insurance.ts`.

**Add a package tier that bundles options**: `contains: ["optionKey", ...]` (keys of the same model) — bundled options render with a green "Sisaldub: <tier>" pill and their price is excluded from the total.

**Import a BMW model / update a spec from a configurator link / hide an option**: follow `.kiro/skills/add-car/SKILL.md` ("BMW: configurator + offer + price list", "Update a variant's spec from a configurator link", "Hide an option"). The BMW i3 (`catalogue/bmw/i3.ts`) is the reference import: full Preisliste option list with codes and rules, EE prices from the offer/configurator, the rest `de-converted` (Est.). Never commit the source PDFs.

**Change the lease formula**: `monthlyPayment()` in `pricing.ts` (money-factor, `moneyFactor = interestRate / 2400`). Add a test in `pricing.test.ts`.

**Add a car preview image** (Car images): the app never hotlinks manufacturer CDNs, because configurator URLs expire. Paste the configurator image URL into `imageSources.<preset>`, run `npm run images:fetch`, set `images.<preset>` to the path it prints (`/images/cars/<carId>/<preset>.<ext>`; a `MISMATCH` line tells you the exact value), and commit the file. The extension comes from the downloaded bytes, not the URL (Mercedes `iris.webp` URLs return AVIF or PNG; on #10 the first request for a new URL returned PNG and later ones AVIF, so if a Mercedes file lands as `.png`, delete it and rerun). The script skips presets that already have a file (any extension); `--force` re-downloads. It prints `OK` / `SKIP` / `FAIL <dir> <preset>: <reason>` / `MISMATCH` lines (`<dir>` is the car id, or the model id for a shared model image, fetched once if any variant using it is active) and exits 1 on any FAIL or MISMATCH, 2 on a usage or catalogue-load error. Disabled cars are not fetched; when re-enabling one, run the script and set its `images`. The script imports the TS catalogue through Node type stripping (`--experimental-strip-types`, a no-op from Node 22.18), so catalogue code must stay erasable TS (no enums, namespaces, parameter properties) and must not touch browser globals at module load. Vite serves `public/` at `/`.

## Conventions

- Prices via `formatEUR` (Estonian locale — `56 290,00 €`); deltas via `formatDelta`.
- Keep logic in `src/domain/` (pure, typed, testable); keep components thin.
- Add short WHY comments for non-obvious decisions; don't narrate WHAT the code does.
- UI text can be Estonian, English, or mixed — match existing patterns.
- Run `npm test` + `npm run typecheck` (or `npm run build`, which does both) before considering a change done. Add tests for any tax/lease math change.
- The fuel icon strings in `fuels.ts` are trusted static SVG injected via `dangerouslySetInnerHTML` in `FuelBadge` — that's the one deliberate raw-HTML sink; don't route user/data-derived strings through it.

## Known quirks

- X3 M50 (disabled) has two rim options named identically ("Star-spoke style 1037 M") at 1260 € and 1779 €, likely a data typo. Since #35 they are two keys (`rims21Style1037`, `rims21Style1037Alt`), so ids and carry-over no longer depend on the name; renaming or deleting the 1779 € one is the owner's call on #23.
- One option order per model: the disabled X3 M50 lists "Adaptiivne M sportveermik" before the panorama roof (the 30e's order), the reverse of its pre-#35 file. Owner accepted it on #35; there is no per-variant order field.
- `bmw_x5_40` points `images.recommended` / `images.full` at `/images/bmw_x5_30d-recommended.jpg` / `/images/bmw_x5_50e-full.jpg`, which aren't in `public/` (#11, listed in `KNOWN_ISSUES`). `polestar_4_coupe` has no `full` image (the old one was the Tesla Model Y render, #11); the preview falls back to `recommended`.
- `public/images/tesla_model_y_req.jpeg` isn't referenced anywhere; the Model Y uses `public/images/cars/tesla_model_y/`.
- A missing local image falls back to a styled "Image coming soon" placeholder via the `<img onError>` handler in `OptionsPanel`.
