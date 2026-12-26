import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import type { Car, CurrentCar } from "../domain/types.ts";
import { cars, activeCars } from "../domain/cars.ts";
import { presets } from "../domain/presets.ts";
import { effectiveInterestRate, rates } from "../domain/rates.ts";
import { optionsForPreset } from "../domain/options.ts";
import { selectionAfterCarSwitch } from "../domain/models.ts";
import { refreshEuribor } from "../domain/ratesFetch.ts";
import { defaultCurrentCar } from "../domain/currentCar.ts";
import {
  BASELINE_STORAGE_KEY,
  isDefaultBaseline,
  isValidAmount,
  parseStoredBaseline,
  serializeBaseline,
  type BaselineField,
} from "../domain/baseline.ts";
import { withViewTransition } from "./viewTransition.ts";

export interface AppState {
  selectedCarId: string;
  selectedOptionIds: Set<string>;
  comparePreset: string;
  failedImages: Record<string, boolean>;
  downpaymentPercent: number;
  interestRate: number;
  residualPercent: number;
  leaseTerm: number;
  /** Bumped whenever the live EURIBOR value changes so views re-derive. */
  ratesVersion: number;
  /** "What I pay today" baseline, user-editable and persisted per browser. */
  currentCar: CurrentCar;
}

export function selectedCar(state: AppState): Car {
  return (
    cars.find((c) => c.id === state.selectedCarId && !c.disabled) ||
    activeCars[0]
  );
}

export function selectedOptions(state: AppState) {
  const car = selectedCar(state);
  if (!car.options) return [];
  return car.options.filter((o) => state.selectedOptionIds.has(o.id));
}

function idsForPreset(car: Car, presetId: string): Set<string> {
  const preset = presets.find((p) => p.id === presetId);
  if (!preset) return new Set();
  return new Set(optionsForPreset(car, preset).map((o) => o.id));
}

export function initialState(): AppState {
  const car = activeCars[0];
  return {
    selectedCarId: car.id,
    selectedOptionIds: idsForPreset(car, "required"),
    comparePreset: "recommended",
    failedImages: {},
    downpaymentPercent: 10,
    interestRate: effectiveInterestRate(car),
    residualPercent: 40,
    leaseTerm: 60,
    ratesVersion: 0,
    // Storage-free on purpose: `reset` and any future URL hydration build on
    // this. The persisted baseline is layered on in the useReducer initializer.
    currentCar: { ...defaultCurrentCar },
  };
}

export type Action =
  | { type: "selectCar"; carId: string }
  | { type: "applyPreset"; presetId: string }
  | { type: "setComparePreset"; presetId: string }
  | { type: "toggleOption"; optionId: string; checked: boolean }
  // By id: two options in one group may share a name (X3 M50 rims, #23).
  | { type: "setGroupOption"; group: string; optionId: string }
  | { type: "setParam"; key: keyof AppState; value: number }
  | { type: "resetInterestRate" }
  | { type: "reset" }
  | { type: "setImageFailed"; src: string }
  | { type: "ratesChanged" }
  | { type: "setBaselineField"; key: BaselineField; value: number }
  | { type: "resetBaseline" };

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "selectCar": {
      const from = selectedCar(state);
      const car =
        cars.find((c) => c.id === action.carId && !c.disabled) || activeCars[0];
      // Snap interest to the newly-selected car's dealer spread + EURIBOR.
      // Slider still overrides freely; changing car resets the what-if.
      // Every entry point (variant dropdown, comparison row) goes through
      // here, so switching to a sibling variant keeps the user's choices
      // the same way everywhere (#8).
      return {
        ...state,
        selectedCarId: car.id,
        interestRate: effectiveInterestRate(car),
        selectedOptionIds: selectionAfterCarSwitch(
          from,
          car,
          state.selectedOptionIds,
        ),
      };
    }
    case "applyPreset": {
      const car = selectedCar(state);
      return { ...state, selectedOptionIds: idsForPreset(car, action.presetId) };
    }
    case "setComparePreset":
      return { ...state, comparePreset: action.presetId };
    case "toggleOption": {
      const ids = new Set(state.selectedOptionIds);
      if (action.checked) ids.add(action.optionId);
      else ids.delete(action.optionId);
      return { ...state, selectedOptionIds: ids };
    }
    case "setGroupOption": {
      const car = selectedCar(state);
      const groupOptions = (car.options || []).filter(
        (o) => o.group === action.group,
      );
      let chosen = groupOptions.find((o) => o.id === action.optionId);
      if (!chosen) chosen = groupOptions.find((o) => o.required);
      const ids = new Set(state.selectedOptionIds);
      for (const o of groupOptions) ids.delete(o.id);
      if (chosen) ids.add(chosen.id);
      return { ...state, selectedOptionIds: ids };
    }
    case "setParam":
      return { ...state, [action.key]: action.value };
    case "resetInterestRate":
      return { ...state, interestRate: effectiveInterestRate(selectedCar(state)) };
    case "reset":
      // The baseline is the user's real-world numbers, persisted across
      // sessions; a single unmodified R keystroke must not wipe it. Only the
      // baseline form's own Reset restores the defaults.
      return { ...initialState(), currentCar: state.currentCar };
    case "setImageFailed": {
      if (state.failedImages[action.src]) return state;
      return {
        ...state,
        failedImages: { ...state.failedImages, [action.src]: true },
      };
    }
    case "ratesChanged":
      // EURIBOR moved: re-derive the current car's interest rate and bump the
      // version so rate-dependent views recompute.
      return {
        ...state,
        interestRate: effectiveInterestRate(selectedCar(state)),
        ratesVersion: state.ratesVersion + 1,
      };
    case "setBaselineField":
      // The form already validates; re-check so no caller can store a
      // negative or NaN amount.
      if (!isValidAmount(action.value)) return state;
      if (state.currentCar[action.key] === action.value) return state;
      return {
        ...state,
        currentCar: { ...state.currentCar, [action.key]: action.value },
      };
    case "resetBaseline":
      return { ...state, currentCar: { ...defaultCurrentCar } };
    default:
      return state;
  }
}

// localStorage can throw (private mode, quota, disabled storage). The baseline
// then just isn't persisted, same as the EURIBOR cache in ratesFetch.ts.
function loadBaseline(): CurrentCar {
  try {
    return parseStoredBaseline(
      localStorage.getItem(BASELINE_STORAGE_KEY),
      defaultCurrentCar,
    );
  } catch {
    return { ...defaultCurrentCar };
  }
}

function saveBaseline(c: CurrentCar): void {
  try {
    // Defaults are not stored, so later changes to currentCar.ts reach
    // anyone who never edited (or who pressed Reset).
    if (isDefaultBaseline(c, defaultCurrentCar)) {
      localStorage.removeItem(BASELINE_STORAGE_KEY);
    } else {
      localStorage.setItem(BASELINE_STORAGE_KEY, serializeBaseline(c));
    }
  } catch {
    // Ignore: persistence is best-effort.
  }
}

function hydratedInitialState(): AppState {
  return { ...initialState(), currentCar: loadBaseline() };
}

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

// Two contexts: DispatchContext holds the reducer's dispatch, which is stable
// for the life of the provider and therefore NEVER changes — components that
// only dispatch (buttons) subscribe to it and never re-render on state
// changes. StateContext changes on every state update; only components that
// actually read state subscribe to it. (React Compiler makes the resulting
// renders cheap, but context propagation happens above the compiler, so
// splitting is the only way to stop dispatch-only components subscribing to
// state at all.)
const StateContext = createContext<AppState | null>(null);
const DispatchContext = createContext<React.Dispatch<Action> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, hydratedInitialState);

  // Persist the baseline only after it actually changes. Skipping the hydrated
  // value means opening the app never rewrites storage, so a blob from a newer
  // version (which parses to defaults here) isn't clobbered by an older tab.
  const hydratedBaseline = useRef(state.currentCar);
  useEffect(() => {
    if (state.currentCar === hydratedBaseline.current) return;
    saveBaseline(state.currentCar);
  }, [state.currentCar]);

  // Kick off the async EURIBOR refresh once. When it changes the rate, snap
  // the current car's interest rate to the new effective value. Silent no-op
  // on failure — the hardcoded value stays.
  useEffect(() => {
    void refreshEuribor(() => dispatch({ type: "ratesChanged" }));
  }, []);

  // Global hotkeys: 1/2/3 apply presets, R resets the configuration (the
  // baseline survives, see the reducer). Guarded so
  // typing in an input / dragging a range doesn't hijack keys.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      // Radios are exempt: the model picker's radios are focusable (sr-only)
      // and clicking a card focuses one, which would otherwise silence the
      // hotkeys after every mouse pick. Digits and R do nothing on a radio.
      if (t && t.matches?.("input:not([type=radio]), select, textarea")) return;
      const presetMap: Record<string, string> = {
        "1": "required",
        "2": "recommended",
        "3": "full",
      };
      if (presetMap[e.key]) {
        const presetId = presetMap[e.key];
        withViewTransition(() => dispatch({ type: "applyPreset", presetId }));
        e.preventDefault();
      } else if (e.key === "r" || e.key === "R") {
        withViewTransition(() => dispatch({ type: "reset" }));
        e.preventDefault();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <DispatchContext value={dispatch}>
      <StateContext value={state}>{children}</StateContext>
    </DispatchContext>
  );
}

export function useAppState(): AppState {
  const ctx = useContext(StateContext);
  if (ctx === null) throw new Error("useAppState must be used within StoreProvider");
  return ctx;
}

export function useDispatch(): React.Dispatch<Action> {
  const ctx = useContext(DispatchContext);
  if (ctx === null) throw new Error("useDispatch must be used within StoreProvider");
  return ctx;
}

// Dispatch for the discrete "new configuration" actions (selectCar,
// applyPreset, reset): runs them inside a View Transition so the preview and
// monthly figure cross-fade. Event handlers only (see withViewTransition).
// Sliders, option toggles and group dropdowns use plain dispatch.
export function useTransitionDispatch(): (action: Action) => void {
  const dispatch = useDispatch();
  return (action) => withViewTransition(() => dispatch(action));
}

// Convenience for components that need both. Subscribes to state, so prefer
// useDispatch() alone in dispatch-only (button) components to avoid
// re-rendering them on every state change.
export function useStore(): StoreValue {
  return { state: useAppState(), dispatch: useDispatch() };
}

// Expose current EURIBOR source/date for the caption (read from the mutable
// rates object; ratesVersion in state forces re-read after a refresh).
export { rates };
