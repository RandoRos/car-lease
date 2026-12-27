---
inclusion: fileMatch
fileMatchPattern: ["src/domain/catalogue/**", "src/domain/cars.ts", "public/images/cars/**", "scripts/fetch-images.mjs"]
---
# Catalogue reference

Hard rules (option keys, never guess figures) are in `AGENTS.md`; the step-by-step procedures (new model, engine variant, overrides, option keys and rules, BMW import, images, hide an option, verify) are in `.kiro/skills/add-car/SKILL.md`. Neither is repeated here.

## Structure
- Model files import only `catalogue/shared.ts` (types, `defineModel`, `paintOptions`), never `cars.ts`: that would be an import cycle. `defineModel` is an identity function whose generic turns a bad override or `contains` key into a type error.
- `cars.ts` runs `expandModel()` over the explicit ordered list `catalogueModels`. Car order = model order, then `variants[]` order; it drives the picker, brand sections and the default car `activeCars[0]` (`ix3_40`, the owner's choice on #35). Pricing, tax, insurance, rates, presets and the UI only see the expanded `Car[]`.
- `_template.ts` documents every field with its unit and source; it is not imported.
- Catalogue code is imported by `images:fetch`, `bmw:ee` and `smoke` through Node type stripping, so it must stay erasable TS (no enums, namespaces or parameter properties) and must not touch browser globals at module load.

## Tests and fixtures
- `catalogue.test.ts` runs `validateModels` (model files as written) and `validateCatalogue` (every expanded car, disabled ones too); the rule names and paths are in `validate.ts` and the failure messages.
- It pins every option id → name (`catalogue/__fixtures__/optionIds.ts`) and the car order. New options need no fixture change; a new car goes into the order fixture as part of its data update.
- `KNOWN_ISSUES` (in the test) lists data problems that need owner values; they show as todos. A stale entry fails the test, so remove it in the PR that fixes the data (issue flow, not a data update).

## Images
Configurator URLs expire, so the app never hotlinks: `imageSources` holds the URL, `npm run images:fetch` downloads it, `images` holds the local path. Per preset (`required` / `recommended` / `full`); there is intentionally no per-paint image. `cropWidth` (number percent or CSS width; > 100 zooms/crops) and `cropAnchor` (`"left"`, the default, trims the right; `"center"` trims symmetrically; any CSS `object-position` works) control the preview crop.

## Known quirks
- X3 M50 (disabled) has two rims named "Star-spoke style 1037 M": `rims21Style1037` (1260 €) and `rims21Style1037Alt` (1779 €), likely a data typo. Renaming or deleting the second is the owner's call on #23.
- One option order per model: the disabled X3 M50 lists "Adaptiivne M sportveermik" before the panorama roof (the 30e's order). Accepted on #35; there is no per-variant order field.
- `bmw_x5_40` points `images.recommended` / `images.full` at files that aren't in `public/` (#11, in `KNOWN_ISSUES`).
- `polestar_4_coupe` has no `full` image (the old one was the Tesla render, #11); the preview falls back to `recommended`.
- `public/images/tesla_model_y_req.jpeg` isn't referenced; the Model Y uses `public/images/cars/tesla_model_y/`.
