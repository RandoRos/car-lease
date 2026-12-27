---
inclusion: fileMatch
fileMatchPattern: ["src/components/**", "src/store/**", "src/App.tsx", "src/main.tsx", "src/index.css"]
---
# UI and store reference

Hard rules (React Compiler, thin components, `src/components/ui/` reuse, money formatting, the `fuels.ts` sink) are in `AGENTS.md`. Not repeated here.

## Store (`src/store/store.tsx`)
- One `useReducer` behind two contexts: `StateContext` (changes every update) and `DispatchContext` (stable). Hooks: `useAppState()` for readers, `useDispatch()` for dispatch-only components, `useStore()` for both. Pure-button components (Header, ModelPicker's cards) use `useDispatch()` alone so they don't re-render on state changes.
- The reducer owns every transition through typed `Action`s (`selectCar`, `applyPreset`, `toggleOption`, `setGroupOption`, `dismissNotice`, `setParam`, `reset`, …). `selectedCar(state)` / `selectedOptions(state)` derive the current car and its options.
- `useTransitionDispatch` runs the discrete "new configuration" actions (selectCar, applyPreset, reset) inside a View Transition; sliders, toggles and group dropdowns use plain dispatch.
- `selectionNotice` (`{ carId, change } | null`) is what the last option or car change removed because of an option rule; it is shown as the swap notice and cleared by the next option/preset/car/reset action or `dismissNotice`. `ratesVersion` is bumped when the live EURIBOR changes so rate-dependent views re-derive.
- Hotkeys (a `StoreProvider` effect): `1`/`2`/`3` apply presets, `R` resets. Ignored while an input (except a radio), select or textarea has focus. `reset` keeps `currentCar`; only the baseline form's own Reset (`resetBaseline`) restores the defaults.
- Selecting a car snaps `interestRate` to its effective rate. The slider is a free what-if override; "Reset to live" shows when the value diverges.

## Components
- Sliders are controlled inputs; React keeps their DOM nodes, so the old vanilla "render once + patch `[data-live]` spans" hack is unnecessary. Don't reintroduce it. JSX escapes text, so there is no `esc()`.
- Model picker: a model with 2+ active variants renders `ModelCard`; its radio selects the shown variant (the selected car if it's in the model, else the cheapest). The variant `Select` sits outside the radio's `<label>` (`LiftCard as="div"`), dispatches through `useTransitionDispatch` and is its own Tab stop. Single-variant models render the plain `Card`. Radios are `sr-only`, not hidden, so the picker stays keyboard reachable.
- The comparison table has one row per variant; the caption is prefixed with the model.
- The option group `<Select>` and `setGroupOption` use option **ids**, so two same-named options in one group stay selectable.
- A missing local image shows the "Image coming soon" placeholder via the `<img onError>` handler in `OptionsPanel`.
- shadcn/Radix was considered and skipped: about five local primitives don't justify the footprint.

## Total Cost of Ownership (`Tco.tsx`)
A `CollapsiblePanel`, closed by default; its heading always shows the configured monthly total and its delta. Two cards: configured car (`computeConfigured`: lease monthly + (annual tax + `insuranceFor(car).annual`) / 12) and current car (`computeCurrent(state.currentCar)`, which adds fuel, maintenance and other per month). Fuel and maintenance aren't modelled per configured car; add car fields and extend `computeConfigured` if needed. The Current card hosts the collapsed `BaselineForm`.
