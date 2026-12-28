---
inclusion: fileMatch
fileMatchPattern: ["src/domain/*.ts", "src/domain/__fixtures__/**", "src/store/**"]
---
# Domain reference (tax, lease, insurance, rates, rules, presets, models, baseline)

Hard rules and the definition of done are in `AGENTS.md`; catalogue procedures are in `.kiro/skills/add-car/SKILL.md`. Neither is repeated here.

## Tax (`taxConfig.ts`, `tax.ts`)
Estonia, M1 passenger cars. `computeTaxFor(car, rule)` = base + marginal CO2 brackets + capped €/kg over the mass threshold. `MassConfig.cap` is one number or a `Record<Powertrain, number>`; `massAmount()` resolves it per car.
- Registration fee (LS § 190²²): one-off, financed with the car. CO2 is charged from the first gram. Mass part capped at €2000 (ICE/PHEV) or €2200 (EV, lg 8).
- Annual tax (MSMS § 12): recurring, shown separately. CO2 exempt below 117 g/km. Mass part capped at €400 (ICE/PHEV) or €440 (EV, lg 8).
- Mass thresholds (täismass): ice 2000, phev 2200, ev 2400 kg.
- Pinned: X3 M50 registration **€3125** (`tax.test.ts`), which validates the formula.
- Known discrepancy: X3 30e (phev, 65 g/km, 2710 kg) annual computes **€254**; the official calculator cites **€223.28**. Pinned as current behaviour with a NOTE. Revisit the annual PHEV mass rate/threshold as its own issue; never fudge the math (it would break the correct 3125).

## Lease (`pricing.ts`)
`monthlyPayment()` uses the money factor `interestRate / 2400`. Any formula change needs a test in `pricing.test.ts`.
- `monthlyAllIn(car, selectedOptions, params, taxConfig)` → `AllIn` is the one source for every view (#40): `lease` ("Liising"), `allIn` ("Kokku kuus" = lease + (annualTax + insurance.annual) / 12) and `totalOverTerm` (downpayment + lease × term + (annualTax + insurance) × years; regTax is already financed in the lease). `financialsFor(car, preset, …)` is a flat mapping of it; the `mainPrices` pin and a parity test hold it.
- `paramsForCar(car, params, rateOverridden)`: the car's own `effectiveInterestRate` unless the user overrode the rate.

## Insurance (`insurance.ts`)
Combined annual = `mtpl + kaskoMonthly × 12`. `kaskoOffers` (several monthly quotes) overrides `kasko`; the app uses their average ("avg of N"). Both default to 0. `insuranceFor` / `insuranceForCurrent` return `{ mtplAnnual, kaskoMonthly, kaskoAnnual, annual, monthly }`; `insuranceFor` adds `mtplKnown` / `kaskoKnown` / `known` (#40). 0 or missing means "not quoted", per part (a real MTPL or kasko quote is never 0); `known` needs both. Unknown parts still sum as 0, so the flags drive display, deltas and ranking only. The baseline (`insuranceForCurrent`) counts as known. History: kasko was once treated as €/yr, which understated insurance about 12×; don't reintroduce raw sums.

## Rates (`rates.ts`, `ratesFetch.ts`)
Effective rate = the car's `baseRate` (dealer spread, percent) + `rates.euribor3m`, via `effectiveInterestRate(car)`. `refreshEuribor()` reads the ECB series `FM/M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA`, which is MONTHLY (a month-old average); the daily `.D.` series was retired and 404s. Cached 12 h in `localStorage` under `carlease:euribor3m`; a fresh cache (age ≤ 12 h) is applied and the network is skipped. The fetch has an 8 s `AbortSignal.timeout`. On failure (timeout included) the hardcoded value stays and `euribor3mSource` reads `"hardcoded (fetch failed)"`. The live daily rate would need a `/api/euribor` proxy, deliberately not built. The store dispatches `ratesChanged` and bumps `ratesVersion` when the value moves.

## Comparison vs current car and between models (`tco.ts`, `comparison.ts`)
- `compareToCurrent(allIn, currentCar)` gives the one "vs current" delta. Like-for-like: an insurance part not quoted for the configured car is left out of BOTH sides (`excludes.mtpl` / `excludes.kasko`), and the baseline's fuel/maintenance/other are left out until #5 (`excludes.running`; `currentCosts().allInWithRunning` keeps the full figure). `comparisonCaveats` gives the "ilma …" / "ei sisalda kütust…" copy. `parts` are per-part deltas, null where unquoted.
- `comparisonRows(cars, preset, params, rateOverridden, taxConfig)`: catalogue order, each car at `paramsForCar`. Cheapest/Priciest by `totalOverTerm`, only among `insurance.known` rows and only with ≥ 2 of them. `sortRows` is stable; by `insurance`, rows without full quotes go last both ways. `DEFAULT_SORT` = total over term, ascending.

## Option rules (`rules.ts`, `optionState.ts`)
- *Selected* = `state.selectedOptionIds`. *Fitted* = selected + the `contains` of selected tiers, minus contents replaced by a same-group pick and contents that clash with a selected option or lose a requirement. Bundled options always yield, so the result doesn't depend on pick order.
- `effectivePrice`: bundled 0 > `includedWith` fitted 0 > lowest matching `priceWith` > `price`.
- `availability`: disabled ("Nõuab: …" / "Ei sobi: …") when a `requires` clause isn't fitted or it clashes with a **dealer-required** option. A clash with the user's own pick swaps that pick out instead (with a notice).
- `normalizeSelection` repairs any selection, priority: dealer-required > the option just picked > other selected > €0 defaults. One pick per group, required floor, excludes, requires cascade; an emptied group gets its first compatible €0 option back. Every option action, preset, carry-over and total goes through it.
- A car without rule fields and without grouped €0 options behaves as before #36: `pricing.test.ts` pins those cars against `__fixtures__/mainPrices.ts`.

## Presets (`presets.ts`, `options.ts`)
`required` = locked options (`required` or `price === 0`); `recommended` = required + `recommended: true`; `full` = everything with `groupPick: "last"` (top item per group; if it had to go, the highest item that fits without removing anything). `optionsForPreset` runs `normalizeSelection`, so presets are always valid; `preset-valid` in `catalogue.test.ts` checks every car × preset.

## Sections (`sections.ts`)
A group's "none" entry (`groupDefaultLabels`) is hidden when the group has a €0/standard option or a fitted bundled default; those are listed by name. Rows land in the first section whose `groups` lists the group or whose `match` regex hits the name; unknown groups fall into the extras section.

## Models and variants (`models.ts`)
- Cars with the same `brand` + `model` are variants of one model. `modelsFor` drops disabled cars; a model sits at its first active variant's catalogue position; variants are sorted cheapest first by `basePrice − discount`, ties keep catalogue order. `modelsByBrand` groups brands at first appearance. `variantLabel` strips the model prefix from the name. `cardTitle` (#30) gives a multi-variant card "model label" + lighter "variant" (full name alone when the name lacks the model prefix; single-variant: the car name); `variantOptionLabel` is "<variant> · <final price>".
- `selectCar` → `selectionAfterCarSwitch`. For a sibling variant, `carryOverSelection` starts from the target's required preset and carries the user's choices **by key**: options locked on the old variant aren't carried; keys locked on the target are already on; keys `"unavailable"` there are dropped; a grouped choice replaces the target's required pick; a key bundled by a selected tier stays selected and isn't charged (`containedByMap`). Any other switch, including re-selecting the same car, resets to the required preset.

## Baseline / current car (`currentCar.ts`, `baseline.ts`)
- Display reads `state.currentCar`, never `defaultCurrentCar`. Units: `mtpl` annual €, `kasko` monthly €, `annualTax` €/yr, the rest €/mo. `label` is fixed.
- Persisted in `localStorage` `carlease:currentCar` as `{"v":1,"currentCar":{…}}` without `label`. IO in `store.tsx` (`loadBaseline` / `saveBaseline`, errors ignored); parsing is pure in `baseline.ts`. `parseAmount` accepts `57,1` or `57.1` and rejects negative, non-numeric and exponent input (no maximum). Missing/invalid blob or unknown `v` → defaults; invalid fields fall back one by one. Defaults aren't stored (the key is removed) and the hydrated value is never written back on load.
- A unit or shape change bumps `BASELINE_VERSION` and adds a migration. The baseline is personal data and never part of URL/shareable state.
