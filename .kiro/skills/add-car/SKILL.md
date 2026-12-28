---
name: add-car
description: Add a new car or engine variant (or kasko quotes, options, image) to the car-lease catalogue in src/domain/catalogue/ (one file per model, ordered in src/domain/cars.ts). Use when the user asks to add or edit a car, variant, option, package tier or insurance quote.
---

# Add or edit a car

No issue is needed when the owner asks for this in chat and gives the source data. Work on a `data/<carId>-<slug>` branch and open a PR. See "Catalogue data updates" in `AGENTS.md` for what counts as data.


Each **model** is one file, `src/domain/catalogue/<brand>/<modelId>.ts`, exporting `defineModel({ id, brand, model?, options, variants: [...] })`. The brand folder is the brand lowercased with spaces → `-` (`Mercedes-Benz` → `mercedes-benz`). The model holds the shared option list, keyed by option key; each entry in `variants[]` is one car (engine/trim) with its own numbers and only the ways its options differ. `expandModel()` (`catalogue/expand.ts`) turns each variant into a `Car`. `src/domain/cars.ts` imports the model files into the ordered list `catalogueModels`. Car order is model order, then `variants[]` order; it drives the picker and the default car (`activeCars[0]`).

## New model

1. Read `src/domain/types.ts` (`Car`, `CarOption`, `CarSource`), `src/domain/catalogue/shared.ts` (`RawModel`, `RawVariant`, `ModelOption`, `VariantOverride`) and `src/domain/catalogue/_template.ts`. The template lists every field with its unit and where to find it.
2. Copy `_template.ts` to `catalogue/<brand>/<modelId>.ts`. Make it `export default defineModel({…})` with `defineModel` imported from `../shared.ts`, and delete the fields that don't apply. The model id is snake_case (`^[a-z0-9_]+$`) and must not equal another model's car id.
3. Add the import to `catalogueModels` in `src/domain/cars.ts`, at the position the owner wants. If you can't tell, ask. Inserting a model in the middle doesn't change any option id.
4. Options: give each one a key (see "Option keys" below), in the order they should be listed. Shared values go on the model option; a variant that differs says so in its own `options` (see "Engine variant").
5. Fields every variant shares (`baseRate`, `mtpl`, `kasko` / `kaskoOffers`, `cropWidth`, `cropAnchor`, `images` / `imageSources`, `source`) can sit on the model; a variant that sets one replaces the model value (no deep merge). `kasko`/`kaskoOffers` and `images`/`imageSources` move as pairs: set either on a variant and both come from the variant. Put images on the variant unless every variant really looks the same; model-level images live in `/images/cars/<modelId>/`.
6. A model with one variant leaves `model` unset (its car then has no `model` and gets the plain picker card). With 2+ variants, `model` is the shared display name (`"BMW i3"`) and each variant `name` starts with it (`"BMW i3 40 xDrive"`), because the dropdown label is the name minus that prefix.
7. Fill `source: { url, retrieved: "YYYY-MM-DD", note? }` from the official configurator or price list the figures came from. `retrieved` is the day you read them.
8. Images. The app never hotlinks a manufacturer CDN.
   1. Paste the configurator image URL for each preset (`required`, `recommended`, `full`) into `imageSources`. Never reuse another car's image URL. Leave a preset out rather than borrowing an image.
   2. Run `npm run images:fetch`. It downloads each new URL into `public/images/cars/<carId>/<preset>.<ext>` (`<modelId>` for model-level images); the extension comes from the bytes, not the URL. Mercedes `iris.webp` URLs return AVIF or PNG; on #10 the first request for a new URL returned PNG and later ones AVIF, so if a Mercedes file lands as `.png`, delete it and rerun.
   3. Set `images.<preset>` to the path from the `OK` line. A `MISMATCH` line prints the exact value to set. Rerun until the summary says `failed 0, mismatched 0`.
   4. A `FAIL <dir> <preset>: <reason>` line (HTTP 404, `not an image (text/html)`, timeout) means the URL is dead or isn't an image. Ask the owner for a working URL; don't substitute another image.
   5. Commit the downloaded files with the car.
9. Show the owner a table of every value and where it came from (page / section of the configurator or spec sheet):
   - `basePrice`: € incl. VAT (km-ga), the variant without options
   - `discount`: € off, from the dealer offer or campaign
   - `co2`: WLTP combined g/km (0 for an EV)
   - `mass`: **täismass** in kg (maximum / gross laden mass), not tühimass or curb weight. Both Estonian taxes use it (MSMS § 12, LS § 190²²; defined in LS § 2 p 89).
   - `powerKw`: kW, not hp
   - `powertrain` / `fuel`: must pair as ev↔electric, phev↔phev, ice↔petrol|diesel
   - every option, with its price (per variant where it differs)
10. **Ask for anything missing.** Never guess or invent a price, CO2, mass, power, rate or insurance figure. Leave the field out (optional ones) or stop and ask (required ones).

## Engine variant

Another engine or trim of a model already in the catalogue is **one more `variants[]` entry** in that model's file, not a new file: its id, name, `basePrice`, `discount`, `powertrain`, `fuel`, `co2`, `mass`, `powerKw`, `source`, and whatever else differs. Then list only how its options differ from the model, by key:

| Override | Meaning | UI |
|---|---|---|
| *(none)* | As defined on the model | as defined |
| `"required"` | Dealer requires it on this variant | locked on, "Required by dealer" |
| `"included"` | Standard on this variant (price 0) | locked on, "Standard" badge |
| `"unavailable"` | Not offered on this variant | hidden |
| `{ price?, required?, included?, recommended?, description? }` | Different price or flags | as defined |

- `name`, `group`, `code`, `section` and `contains` can't differ per variant: a key means one option across the model. If the variants really sell different things, use two keys.
- `included` can't be combined with `required: true` or a `price` (`override-conflict`).
- Switching variant carries the user's choices across **by key**, so a shared option must use the same key, never a copy under a new one.
- A fully electric car is never a variant of an ICE/PHEV model (the iX3 is its own model, not an X3); `catalogue.test.ts` fails on the mix (`model-ev-mix`). Ask the owner if you're unsure whether two cars are one model.
- The variant dropdown lists variants cheapest first (`basePrice − discount`), whatever the `variants[]` order.

## Option keys

- lowerCamelCase ASCII, `^[a-z][A-Za-z0-9]*$`, named after what the option is (English short form): `mSportPro`, `panoramaRoof`, `heatedWheel`. Rims: `rims<inch>Style<no>` (`rims21Style1037`). Never integer-like: JS lists integer keys first, which breaks the display order.
- The option id is `"<carId>#<key>"`. Selections and (after #3) shared URLs use it. **Never rename or delete a released key**; reordering or inserting options is safe and only changes the display order. `catalogue.test.ts` pins every existing id → name.
- `code` (optional) is the manufacturer option code (BMW SA-Nr. `337`, rims `3SL`, paint `C7U`), not shown in the UI.

## Option rules (#36)
Fields on a model option (keys of the same model; `defineModel` makes a typo a type error). The rules engine is `src/domain/rules.ts`; presets, carry-over, totals and the UI all use it.
| Field | Price list wording | Effect |
|---|---|---|
| `priceSource: "ee-config" \| "ee-offer" \| "de-converted"` | – | Where `price` came from. `de-converted` shows an "Est." badge. Omit on pre-#36 data. |
| `priceWith: { mSport: 110 }` or `{ mSport: { price, priceSource } }` | "In Verbindung mit M Sportpaket 100,–" | Price while that option is fitted; the lowest match wins. |
| `includedWith: ["mSportPro"]` | "In Verbindung mit M Sportpaket Pro –,–" | Free while it is fitted, but still the user's choice (not fitted automatically). |
| `requires: ["mSport", "mSportPro"]` / `[["mSport", "mSportPro"], ["adaptiveMSuspension"]]` | "Nur in Verbindung mit …" (oder / und) | Flat list: any one. List of lists: one from each. Unmet: disabled, "Nõuab: …". A change that breaks it removes it, with a notice. |
| `excludes: ["mSport"]` | "Nicht in Verbindung mit …" | Checked both ways. Picking one swaps the other out (notice), unless the other is dealer-required: then it is disabled, "Ei sobi: …". |
| `contains: [...]` (tier) | "Im Umfang … enthalten" | Default content, fitted automatically and free. A user pick in the same `group` replaces it (user's rims replace the package rims). |
| `hidden: true` | – | Curation: not shown on any variant, key kept (see "Hide an option"). |
- `contains` is for content the tier fits by itself; `includedWith` is for "free with" alternatives. Never both for one pair (`rule-conflict`).
- Validation (`catalogue.test.ts`): `unique-code`, `rule-key-exists`, `rule-self`, `rule-conflict`, `price-source` (paint is never `de-converted`), `rule-ids-exist`, `requires-satisfiable`, `required-compatible`, `preset-valid`.
## BMW: configurator + offer + price list
Inputs from the owner: (a) the Estonian dealer offer per engine (PDF), (b) the BMW.de Preisliste (PDF), (c) configure.bmw.ee links if any. **Never commit the PDFs or text extracted from them**; name them in `source.note`. The BMW i3 (`catalogue/bmw/i3.ts`) is the worked example.
1. Read (b): every □ option with SA-Nr. (`code`), DE price incl. 19 % (and its "In Verbindung mit" prices), ■/□ per engine, package contents and rules, kW and Zulässiges Gesamtgewicht (täismass). Content with no price and no choice (9T1, 9T2, 3M1, 3M2, 9TB, 4GQ, 4UR) goes into the package or interior `description`, not into options.
2. Read (a): base price, discount, dealer-required codes and their EE prices.
3. Optional, only if the owner asks for configurator prices: list the links (and their count) to the owner, then run `npm run bmw:ee -- <link> …` or `--model NA0G50 --variant 31JB --codes FSGSW,P0300,S0337`. It prints code → EE price → status, the totals with the package remainder (the header package isn't a row), requested vs resolved codes (the resolver's rule cross-check), tech data and CoSy image URLs. Dev-only: never in CI or the app, one page at a time, at most 25 links per run.
4. Field sources and precedence:
   - Option price: **ee-config > ee-offer > de-converted** (`deToEe()` in `src/domain/priceConvert.ts`: DE ÷ 1.19 × 1.24, rounded up to 10 €). Record the source in `priceSource`.
   - Paint: never converted. Import paint **tiers**, not every colour: white (or the model's standard colour) is the implicit group default; metallic is the configurator's flat 1 110 €; add Individual / Frozen / M colours only with an Estonian price, else leave the tier out and list it in the PR. Put the colour codes in the tier's `description`.
   - `basePrice` and `discount`: the EE offer only (BMW base prices don't follow the conversion).
   - `mass`: Preisliste Zulässiges Gesamtgewicht (configure.bmw.ee "Lubatud koormus" shows the same value). `powerKw`: offer = configurator = Preisliste. `co2`: WLTP (0 for an EV).
   - Per engine: ■ → `"included"`, missing → `"unavailable"`. Dealer-required (offer) → `"required"`.
   - Rules: the Preisliste text; where the configurator resolver disagrees, follow the resolver (EE market) and add a comment.
   - An "In Verbindung mit" price whose base price is unknown or ambiguous: don't guess the base. If the trigger is dealer-required on every variant, model only the known price and add `requires` on the trigger with a comment (the i3's M colours and Contemporary interiors).
5. Names: the EE offer name, else the configurator row name, else the German Preisliste name verbatim. Pinned names don't change.
6. Report in the PR: option table (key, code, name, price, source, status per variant), offer/configurator reconciliation (required preset total = offer "Soodushind Teile" + registration tax), mismatches between sources, options left out and why, prices still needing an Estonian figure.
## Update a variant's spec from a configurator link
This is how the owner updates "recommended" (or any spec) later: they paste a configure.bmw.ee link.
1. Run `npm run bmw:ee -- <link>` (one page load). Save the output outside the repo.
2. Map each resolved code to an option key through the model's `code` fields (`P0…` paint codes map to the paint tier whose `description` lists the code; `P0300` white is the default, no key). Ignore `seeria` rows and content codes. A priced code with no key is a new option: add it (price from the row, `priceSource: "ee-config"`).
3. Set the flags the owner asked for: `recommended: true` on the mapped options (model-level if it holds for every variant, else in that variant's `options`), or `"required"` for a new dealer requirement. Remove `recommended` from options the link no longer has, if the owner wants the link to *be* the recommended spec.
4. Check: `npm test` (`preset-valid` fails if the flagged set can't be fitted together), then compare the app's recommended total with the link's "Hind kokku" minus the registration tax (no dealer discount in the configurator). Any row price that differs from the file: update it and its `priceSource`, and list it in the PR.
## Hide an option (curation)
To stop showing an option without breaking ids, add `hidden: true` to the model option. It disappears on every variant (as if `"unavailable"` everywhere) and drops out of other options' `contains` / rules; its key and id stay reserved, so **never delete the key**. To hide it on one variant only, use `"unavailable"` there. If hiding empties another option's `requires` clause, the test reports `requires-satisfiable`: hide that option too, or ask the owner. Remove the line to show it again.
## Edit an existing car

- Units: `mtpl` is ANNUAL €. `kasko` is MONTHLY €. Several quotes go in `kaskoOffers: number[]` (monthly each; the app averages them). `baseRate` is the dealer spread in percent.
- Options: mutually-exclusive choices share a `group`. Register a new group in `src/domain/sections.ts` (`groupLabels`, `groupDefaultLabels`, and a section's `groups`). A group can have at most one `required` option per variant. A tier that bundles others uses `contains: [option keys of this model]`; on a variant where a bundled key is `"unavailable"` it drops out of the bundle. Use `...paintOptions({...})` from `catalogue/shared.ts` for the standard BMW-style paint group (keys `customMetallic`, `individual`, `frozenMatt`).
- Images: `images.*` are always local `/images/cars/<carId>/<preset>.<ext>` paths paired with an `imageSources` URL (the test enforces both and checks the file exists). To change one image, replace its `imageSources` URL, delete the old file, run `npm run images:fetch`, then check that `images` still matches. (`--force` re-downloads every image.) Disabled cars aren't fetched; when re-enabling one, run the script and set its `images`.
- To make two standalone models one model, merge them into one file with two variants (rules as in "Engine variant"). Keep the option keys the cars already use, or the old ids break.
- When the data changes, update `source.retrieved` (and `source.url` if it moved).

## Verify

1. Run `npm run check` (typecheck + tests). `catalogue.test.ts` runs the model-file rules (`validateModels`) on every model file and the car rules (`validateCatalogue`) on every expanded car. `defineModel` also makes a typo in an override or `contains` key a type error.
2. If the test reports a problem you can't fix without a value from the owner, ask the owner. Don't silence it. Only the owner decides whether a problem becomes a `KNOWN_ISSUES` entry, and that entry must reference an issue.
3. Compute the car's registration and annual tax with `computeTaxFor` and show the owner the numbers, so they can compare them with the official Estonian calculator.
