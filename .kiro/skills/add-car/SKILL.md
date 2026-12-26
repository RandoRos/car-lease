---
name: add-car
description: Add a new car or engine variant (or kasko quotes, options, image) to the car-lease catalogue in src/domain/catalogue/ (one file per model, ordered in src/domain/cars.ts). Use when the user asks to add or edit a car, variant, option, package tier or insurance quote.
---

# Add or edit a car

No issue is needed when the owner asks for this in chat and gives the source data. Work on a `data/<carId>-<slug>` branch and open a PR. See "Exception: catalogue data updates" in `.kiro/steering/workflow.md` for what counts as data.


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
   2. Run `npm run images:fetch`. It downloads each new URL into `public/images/cars/<carId>/<preset>.<ext>` (`<modelId>` for model-level images); the extension comes from the bytes.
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

## Edit an existing car

- Units: `mtpl` is ANNUAL €. `kasko` is MONTHLY €. Several quotes go in `kaskoOffers: number[]` (monthly each; the app averages them). `baseRate` is the dealer spread in percent.
- Options: mutually-exclusive choices share a `group`. Register a new group in `src/domain/sections.ts` (`groupLabels`, `groupDefaultLabels`, and a section's `groups`). A group can have at most one `required` option per variant. A tier that bundles others uses `contains: [option keys of this model]`; on a variant where a bundled key is `"unavailable"` it drops out of the bundle. Use `...paintOptions({...})` from `catalogue/shared.ts` for the standard BMW-style paint group (keys `customMetallic`, `individual`, `frozenMatt`).
- Images: `images.*` are always local `/images/cars/<carId>/<preset>.<ext>` paths paired with an `imageSources` URL (the test enforces both and checks the file exists). To change one image, replace its `imageSources` URL, delete the old file, run `npm run images:fetch`, then check that `images` still matches. (`--force` re-downloads every image.) Disabled cars aren't fetched; when re-enabling one, run the script and set its `images`.
- To make two standalone models one model, merge them into one file with two variants (rules as in "Engine variant"). Keep the option keys the cars already use, or the old ids break.
- When the data changes, update `source.retrieved` (and `source.url` if it moved).

## Verify

1. Run `npm run typecheck && npm test`. `catalogue.test.ts` runs the model-file rules (`validateModels`) on every model file and the car rules (`validateCatalogue`) on every expanded car. `defineModel` also makes a typo in an override or `contains` key a type error.
2. If the test reports a problem you can't fix without a value from the owner, ask the owner. Don't silence it. Only the owner decides whether a problem becomes a `KNOWN_ISSUES` entry, and that entry must reference an issue.
3. Compute the car's registration and annual tax with `computeTaxFor` and show the owner the numbers, so they can compare them with the official Estonian calculator.
