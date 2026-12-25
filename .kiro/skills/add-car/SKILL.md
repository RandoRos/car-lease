---
name: add-car
description: Add a new car (or kasko quotes, options, image) to the car-lease catalogue in src/domain/catalogue/ (one file per car, ordered in src/domain/cars.ts). Use when the user asks to add or edit a car, option, package tier or insurance quote.
---

# Add or edit a car
No issue is needed when the owner asks for this in chat and gives the source data. Work on a `data/<carId>-<slug>` branch and open a PR. See "Exception: catalogue data updates" in `.kiro/steering/workflow.md` for what counts as data.


Each car is one file, `src/domain/catalogue/<brand>/<carId>.ts`. The brand folder is the brand lowercased with spaces → `-` (`Mercedes-Benz` → `mercedes-benz`). `src/domain/cars.ts` imports the files into an ordered list. That order drives the picker and the default car (`activeCars[0]`).

## New car

1. Read `src/domain/types.ts` (`Car`, `CarOption`, `CarSource`) and `src/domain/catalogue/_template.ts`. The template lists every field with its unit and where to find it.
2. Copy `_template.ts` to `catalogue/<brand>/<carId>.ts`. Rename `carTemplate` to `car`, type it `const car: RawCar = {…}`, add `export default car;`, and delete the fields that don't apply.
3. Add the import to the ordered list in `src/domain/cars.ts`, at the position the owner wants. If you can't tell, ask. Inserting a car in the middle doesn't change any option id.
4. Fill `source: { url, retrieved: "YYYY-MM-DD", note? }` from the official configurator or price list the figures came from. `retrieved` is the day you read them.
5. Images. The app never hotlinks a manufacturer CDN.
   1. Paste the configurator image URL for each preset (`required`, `recommended`, `full`) into `imageSources`. Never reuse another car's image URL. Leave a preset out rather than borrowing an image.
   2. Run `npm run images:fetch`. It downloads each new URL into `public/images/cars/<carId>/<preset>.<ext>`; the extension comes from the bytes.
   3. Set `images.<preset>` to the path from the `OK` line. A `MISMATCH` line prints the exact value to set. Rerun until the summary says `failed 0, mismatched 0`.
   4. A `FAIL <carId> <preset>: <reason>` line (HTTP 404, `not an image (text/html)`, timeout) means the URL is dead or isn't an image. Ask the owner for a working URL; don't substitute another image.
   5. Commit the downloaded files with the car.
6. Show the owner a table of every value and where it came from (page / section of the configurator or spec sheet):
   - `basePrice`: € incl. VAT (km-ga), the variant without options
   - `discount`: € off, from the dealer offer or campaign
   - `co2`: WLTP combined g/km (0 for an EV)
   - `mass`: **täismass** in kg (maximum / gross laden mass), not tühimass or curb weight. Both Estonian taxes use it (MSMS § 12, LS § 190²²; defined in LS § 2 p 89).
   - `powerKw`: kW, not hp
   - `powertrain` / `fuel`: must pair as ev↔electric, phev↔phev, ice↔petrol|diesel
   - every option, with its price
7. Variant of a model already in the catalogue (another engine or trim, e.g. a second X3)? Set the same `model` string on every variant, e.g. `model: "BMW X3"`, and start each `name` with it (`"BMW X3 30e"`), because the dropdown label is the name minus that prefix. Variants share one picker card with a variant dropdown, cheapest first (`basePrice − discount`). A fully electric car is never a variant of an ICE/PHEV model (the iX3 is its own model, not an X3); `catalogue.test.ts` fails on the mix (`model-ev-mix`). Name shared options exactly as the other variants do: switching variant carries the user's choices across by option name. Ask the owner if you're unsure whether two cars are one model.
8. **Ask for anything missing.** Never guess or invent a price, CO2, mass, power, rate or insurance figure. Leave the field out (optional ones) or stop and ask (required ones).

## Edit an existing car

- **Append options; never reorder or rename existing ones.** Option ids are `"<carId>#<index>"`, and `catalogue.test.ts` pins every existing id → name.
- Units: `mtpl` is ANNUAL €. `kasko` is MONTHLY €. Several quotes go in `kaskoOffers: number[]` (monthly each; the app averages them). `baseRate` is the dealer spread in percent.
- Options: mutually-exclusive choices share a `group`. Register a new group in `src/domain/sections.ts` (`groupLabels`, `groupDefaultLabels`, and a section's `groups`). A group can have at most one `required` option. A tier that bundles others uses `contains: [exact option names of this car]`. Option names must be unique within a car. Use `paintOptions({...})` from `catalogue/shared.ts` for the standard BMW-style paint group.
- Images: `images.*` are always local `/images/cars/<carId>/<preset>.<ext>` paths paired with an `imageSources` URL (the test enforces both and checks the file exists). To change one image, replace its `imageSources` URL, delete the old file, run `npm run images:fetch`, then check that `images` still matches. (`--force` re-downloads every image.) Disabled cars aren't fetched; when re-enabling one, run the script and set its `images`.
- To group existing cars as variants, add the same `model` to each (rules as in step 7 of "New car"). It changes no option id.
- When the data changes, update `source.retrieved` (and `source.url` if it moved).

## Verify

1. Run `npm run typecheck && npm test`. `catalogue.test.ts` runs every catalogue rule on every car.
2. If the test reports a problem you can't fix without a value from the owner, ask the owner. Don't silence it. Only the owner decides whether a problem becomes a `KNOWN_ISSUES` entry, and that entry must reference an issue.
3. Compute the car's registration and annual tax with `computeTaxFor` and show the owner the numbers, so they can compare them with the official Estonian calculator.
