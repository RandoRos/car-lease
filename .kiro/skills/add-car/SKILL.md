---
name: add-car
description: Add a new car (or kasko quotes, options, image) to the car-lease catalogue in src/domain/catalogue/ (one file per car, ordered in src/domain/cars.ts). Use when the user asks to add or edit a car, option, package tier or insurance quote.
---

# Add or edit a car

Each car is one file, `src/domain/catalogue/<brand>/<carId>.ts`. The brand folder is the brand lowercased with spaces → `-` (`Mercedes-Benz` → `mercedes-benz`). `src/domain/cars.ts` imports the files into an ordered list. That order drives the picker and the default car (`activeCars[0]`).

## New car

1. Read `src/domain/types.ts` (`Car`, `CarOption`, `CarSource`) and `src/domain/catalogue/_template.ts`. The template lists every field with its unit and where to find it.
2. Copy `_template.ts` to `catalogue/<brand>/<carId>.ts`. Rename `carTemplate` to `car`, type it `const car: RawCar = {…}`, add `export default car;`, and delete the fields that don't apply.
3. Add the import to the ordered list in `src/domain/cars.ts`, at the position the owner wants. If you can't tell, ask. Inserting a car in the middle doesn't change any option id.
4. Fill `source: { url, retrieved: "YYYY-MM-DD", note? }` from the official configurator or price list the figures came from. `retrieved` is the day you read them.
5. Fill `imageSources` with the configurator image URL for each preset (`required`, `recommended`, `full`). Never reuse another car's image URL.
6. Show the owner a table of every value and where it came from (page / section of the configurator or spec sheet):
   - `basePrice`: € incl. VAT (km-ga), the variant without options
   - `discount`: € off, from the dealer offer or campaign
   - `co2`: WLTP combined g/km (0 for an EV)
   - `mass`: **täismass** in kg (maximum / gross laden mass), not tühimass or curb weight. Both Estonian taxes use it (MSMS § 12, LS § 190²²; defined in LS § 2 p 89).
   - `powerKw`: kW, not hp
   - `powertrain` / `fuel`: must pair as ev↔electric, phev↔phev, ice↔petrol|diesel
   - every option, with its price
7. **Ask for anything missing.** Never guess or invent a price, CO2, mass, power, rate or insurance figure. Leave the field out (optional ones) or stop and ask (required ones).

## Edit an existing car

- **Append options; never reorder or rename existing ones.** Option ids are `"<carId>#<index>"`, and `catalogue.test.ts` pins every existing id → name.
- Units: `mtpl` is ANNUAL €. `kasko` is MONTHLY €. Several quotes go in `kaskoOffers: number[]` (monthly each; the app averages them). `baseRate` is the dealer spread in percent.
- Options: mutually-exclusive choices share a `group`. Register a new group in `src/domain/sections.ts` (`groupLabels`, `groupDefaultLabels`, and a section's `groups`). A group can have at most one `required` option. A tier that bundles others uses `contains: [exact option names of this car]`. Option names must be unique within a car. Use `paintOptions({...})` from `catalogue/shared.ts` for the standard BMW-style paint group.
- Images: local files go in `public/images/` and are referenced as `/images/x.jpg`. The test checks that the file exists.
- When the data changes, update `source.retrieved` (and `source.url` if it moved).

## Verify

1. Run `npm run typecheck && npm test`. `catalogue.test.ts` runs every catalogue rule on every car.
2. If the test reports a problem you can't fix without a value from the owner, ask the owner. Don't silence it. Only the owner decides whether a problem becomes a `KNOWN_ISSUES` entry, and that entry must reference an issue.
3. Compute the car's registration and annual tax with `computeTaxFor` and show the owner the numbers, so they can compare them with the official Estonian calculator.
