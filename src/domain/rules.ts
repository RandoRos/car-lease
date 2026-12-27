// Option rules (#36): which options are fitted, what each one costs, which
// can be picked, and how a selection is repaired after a pick. Pure; the
// store, presets, carry-over and pricing all go through here, so a rule means
// the same thing everywhere.
//
// Terms:
//  - selected: the ids in state.selectedOptionIds (the user's picks plus the
//    locked defaults a preset put there);
//  - fitted: selected + the options bundled by a selected tier (`contains`),
//    which stay virtual (never stored), as before #36.
// A car without rule fields (priceWith, includedWith, requires, excludes) and
// without grouped €0 options behaves exactly as before; pricing.test.ts pins
// that against the main-branch numbers.
import type { Car, CarOption, PriceSource } from "./types.ts";

/** Why an option can't be picked, or why it was taken out. */
export type Reason =
  | { kind: "requires"; anyOf: string[] } // one unmet clause
  | { kind: "excludedBy"; id: string }; // the fitted option it can't go with

export interface SelectionChange {
  /** Selected options a change took out, with the rule that did it. */
  removed: { id: string; reason: Reason }[];
  /** Options that came in as the replacement default of a group or a
   * locked default (e.g. the M Sport rims after the standard ones left). */
  added: { id: string }[];
}

export interface SelectionResult {
  ids: Set<string>;
  change: SelectionChange;
}

export const noChange = (): SelectionChange => ({ removed: [], added: [] });

/** The selection as rules see it. Build once per render with viewOf(). */
export interface SelectionView {
  car: Car;
  selected: ReadonlySet<string>;
  fitted: ReadonlySet<string>;
  /** Fitted id → id of the selected tier that bundles it. */
  containedBy: ReadonlyMap<string, string>;
}

export type PriceVia =
  | { kind: "bundled"; id: string }
  | { kind: "includedWith"; id: string }
  | { kind: "priceWith"; id: string };

export interface EffectivePrice {
  price: number;
  /** The option's own price, for "muidu …" hints. */
  base: number;
  priceSource?: PriceSource;
  /** Set when a rule, not the option's own price, decided it. */
  via?: PriceVia;
}

function optionsOf(car: Car): CarOption[] {
  return car.options ?? [];
}

function byIdOf(car: Car): Map<string, CarOption> {
  return new Map(optionsOf(car).map((o) => [o.id, o]));
}

/** Two options that can't be fitted together (excludes, either way). */
export function conflicts(a: CarOption, b: CarOption): boolean {
  return (
    a.id !== b.id &&
    (!!a.excludes?.includes(b.id) || !!b.excludes?.includes(a.id))
  );
}

/** The first clause of `option.requires` that `fitted` doesn't meet. */
export function unmetClause(
  option: CarOption,
  fitted: ReadonlySet<string>,
): string[] | undefined {
  return (option.requires ?? []).find(
    (clause) => !clause.some((id) => id !== option.id && fitted.has(id)),
  );
}

// A €0 option that isn't dealer-required: standard on the variant or a free
// row. It is the default a group falls back to, and the first to go when a
// pick conflicts with it.
function isDefault(option: CarOption): boolean {
  return !option.required && option.price === 0;
}

/** Fitted set and tier map for a selection. A tier's content is fitted
 * unless a selected option of the same group replaces it (a user's rims
 * replace the package rims), it conflicts with a selected option, or its
 * own requirement fails. Selected options always win over bundled ones, so
 * the result doesn't depend on the order of picks. */
export function viewOf(
  car: Car,
  selectedIds: ReadonlySet<string>,
): SelectionView {
  const options = optionsOf(car);
  const byId = byIdOf(car);
  const selected = new Set([...selectedIds].filter((id) => byId.has(id)));
  const selectedGroups = new Set(
    options.filter((o) => o.group && selected.has(o.id)).map((o) => o.group),
  );
  const tierOf = new Map<string, string>();
  for (const tier of options) {
    if (!selected.has(tier.id)) continue;
    for (const id of tier.contains ?? []) {
      const option = byId.get(id);
      if (!option || tierOf.has(id)) continue;
      // Selected and bundled: bundled (not charged), as before #36.
      if (selected.has(id)) tierOf.set(id, tier.id);
      else if (!(option.group && selectedGroups.has(option.group)))
        tierOf.set(id, tier.id);
    }
  }
  const fitted = new Set([...selected, ...tierOf.keys()]);
  // Drop virtual (bundled, not selected) options that clash with a selected
  // one or lose their requirement; repeat, since one drop can break another.
  for (let changed = true; changed; ) {
    changed = false;
    for (const id of tierOf.keys()) {
      if (selected.has(id) || !fitted.has(id)) continue;
      const option = byId.get(id)!;
      const clash = [...selected].some((s) => conflicts(option, byId.get(s)!));
      if (clash || unmetClause(option, fitted)) {
        fitted.delete(id);
        changed = true;
      }
    }
  }
  const containedBy = new Map(
    [...tierOf].filter(([id]) => fitted.has(id)),
  );
  return { car, selected, fitted, containedBy };
}

/** What an option costs in this selection. Precedence: bundled by a fitted
 * tier (0) > includedWith a fitted option (0) > the lowest matching
 * priceWith (first declared on a tie) > its own price. The lowest wins
 * because every BMW "In Verbindung mit" price is a discount, and it keeps the
 * result independent of key order. */
export function effectivePrice(
  option: CarOption,
  view: SelectionView,
): EffectivePrice {
  const base = option.price;
  const own: EffectivePrice = { price: base, base };
  if (option.priceSource) own.priceSource = option.priceSource;
  const tier = view.containedBy.get(option.id);
  if (tier !== undefined)
    return { price: 0, base, via: { kind: "bundled", id: tier } };
  const free = (option.includedWith ?? []).find((id) => view.fitted.has(id));
  if (free !== undefined)
    return { price: 0, base, via: { kind: "includedWith", id: free } };
  let best: EffectivePrice | undefined;
  for (const entry of option.priceWith ?? []) {
    if (!view.fitted.has(entry.id)) continue;
    if (best === undefined || entry.price < best.price) {
      best = {
        price: entry.price,
        base,
        via: { kind: "priceWith", id: entry.id },
      };
      const source = entry.priceSource ?? option.priceSource;
      if (source) best.priceSource = source;
    }
  }
  return best ?? own;
}

export type Availability =
  | { ok: true; replaces: string[] }
  | { ok: false; reasons: Reason[] };

/** Can `option` be picked now? Disabled when a requirement isn't fitted (no
 * auto-add: the user picks the requirement first) or when it clashes with a
 * dealer-required option. A clash with the user's own picks is not
 * disabling: picking swaps those out (`replaces`), and the store shows a
 * notice. */
export function availability(
  option: CarOption,
  view: SelectionView,
): Availability {
  const byId = byIdOf(view.car);
  const reasons: Reason[] = [];
  const fittedNoGroup = new Set(
    [...view.fitted].filter((id) => {
      const o = byId.get(id);
      return !(option.group && o?.group === option.group && id !== option.id);
    }),
  );
  for (const clause of option.requires ?? []) {
    if (!clause.some((id) => id !== option.id && fittedNoGroup.has(id)))
      reasons.push({ kind: "requires", anyOf: clause });
  }
  for (const id of view.fitted) {
    const other = byId.get(id);
    if (other?.required && conflicts(option, other))
      reasons.push({ kind: "excludedBy", id });
  }
  if (reasons.length) return { ok: false, reasons };
  const replaces = [...view.fitted].filter((id) => {
    const other = byId.get(id)!;
    if (id === option.id) return false;
    return (
      conflicts(option, other) ||
      (!!option.group && other.group === option.group && view.selected.has(id))
    );
  });
  return { ok: true, replaces };
}

/** Repairs a selection so every rule holds. Priority when two options clash:
 * dealer-required > `pinned` (the option just picked) > other selected >
 * €0 defaults; bundled options yield to all selected ones (viewOf). Steps,
 * repeated until nothing changes:
 *  1. one pick per group (the highest priority stays);
 *  2. every dealer-required option is on, unless another pick of its group
 *     replaces it (the floor a pick may replace, as before #36);
 *  3. of two selected options that exclude each other, the lower one goes;
 *  4. a selected option whose requirement isn't fitted goes (cascades: no
 *     adaptive suspension → no 21" rims);
 *  5. a group left with nothing fitted gets its first compatible €0 option
 *     back, and so does a missing ungrouped €0 option, so the result doesn't
 *     depend on history (M Sport off → the standard rims return).
 * Capped at options.length + 2 passes; the exhaustive test asserts the cap
 * is never what stops it. */
export function normalizeSelection(
  car: Car,
  ids: Iterable<string>,
  pinned?: string,
): { ids: Set<string>; removed: Map<string, Reason>; passes: number } {
  const options = optionsOf(car);
  const byId = byIdOf(car);
  const order = new Map(options.map((o, i) => [o.id, i]));
  const S = new Set([...ids].filter((id) => byId.has(id)));
  const removed = new Map<string, Reason>();
  const priority = (id: string): number => {
    const o = byId.get(id)!;
    if (o.required) return 4;
    if (id === pinned) return 3;
    return isDefault(o) ? 1 : 2;
  };
  // Lower priority loses; on a tie the later-declared option goes.
  const loser = (a: string, b: string): string => {
    const pa = priority(a);
    const pb = priority(b);
    if (pa !== pb) return pa < pb ? a : b;
    return order.get(a)! > order.get(b)! ? a : b;
  };
  const sorted = () =>
    [...S].sort((a, b) => order.get(a)! - order.get(b)!);
  const cap = options.length + 2;
  let passes = 0;
  for (let changed = true; changed && passes < cap; passes++) {
    changed = false;
    // 1. one pick per group
    const pickOf = new Map<string, string>();
    for (const id of sorted()) {
      const g = byId.get(id)!.group;
      if (!g) continue;
      const kept = pickOf.get(g);
      if (kept === undefined) pickOf.set(g, id);
      else {
        const out = loser(kept, id);
        S.delete(out);
        pickOf.set(g, out === kept ? id : kept);
        changed = true;
      }
    }
    // 2. dealer-required
    for (const o of options) {
      if (!o.required || S.has(o.id)) continue;
      if (o.group && pickOf.has(o.group)) continue;
      S.add(o.id);
      if (o.group) pickOf.set(o.group, o.id);
      changed = true;
    }
    // 3. excludes between selected options
    for (const a of sorted()) {
      if (!S.has(a)) continue;
      for (const b of sorted()) {
        if (a === b || !S.has(b) || !S.has(a)) continue;
        if (!conflicts(byId.get(a)!, byId.get(b)!)) continue;
        const out = loser(a, b);
        S.delete(out);
        removed.set(out, { kind: "excludedBy", id: out === a ? b : a });
        changed = true;
      }
    }
    // 4. requirements
    const view = viewOf(car, S);
    for (const id of sorted()) {
      const o = byId.get(id)!;
      if (o.required) continue;
      const clause = unmetClause(o, view.fitted);
      if (clause) {
        S.delete(id);
        removed.set(id, { kind: "requires", anyOf: clause });
        changed = true;
      }
    }
    if (changed) continue;
    // 5. defaults (only once the selection above is stable)
    const fitted = viewOf(car, S).fitted;
    const fittedOptions = [...fitted].map((id) => byId.get(id)!);
    const fits = (o: CarOption) =>
      !unmetClause(o, fitted) && !fittedOptions.some((f) => conflicts(o, f));
    const fittedGroups = new Set(fittedOptions.map((o) => o.group));
    const tried = new Set<string>();
    for (const o of options) {
      if (!isDefault(o) || fitted.has(o.id)) continue;
      if (o.group) {
        if (fittedGroups.has(o.group) || tried.has(o.group)) continue;
        if (!fits(o)) continue;
        tried.add(o.group);
      } else if (!fits(o)) continue;
      S.add(o.id);
      removed.delete(o.id);
      changed = true;
    }
  }
  return { ids: S, removed, passes };
}

function changeBetween(
  car: Car,
  before: SelectionView,
  after: SelectionView,
  removedWhy: ReadonlyMap<string, Reason>,
  intended: ReadonlySet<string>,
): SelectionChange {
  const byId = byIdOf(car);
  const removed: SelectionChange["removed"] = [];
  for (const id of before.selected) {
    if (after.selected.has(id) || intended.has(id)) continue;
    const reason = removedWhy.get(id);
    if (reason) removed.push({ id, reason });
  }
  const removedGroups = new Set(
    removed.map((r) => byId.get(r.id)?.group).filter(Boolean),
  );
  const added = [...after.fitted]
    .filter((id) => !before.fitted.has(id) && !intended.has(id))
    .filter((id) => {
      const g = byId.get(id)?.group;
      return g !== undefined && removedGroups.has(g);
    })
    .map((id) => ({ id }));
  return { removed, added };
}

/** Check or uncheck one option, then repair the selection. */
export function applyToggle(
  car: Car,
  selectedIds: ReadonlySet<string>,
  optionId: string,
  checked: boolean,
): SelectionResult {
  const before = viewOf(car, selectedIds);
  const next = new Set(selectedIds);
  if (checked) next.add(optionId);
  else next.delete(optionId);
  const result = normalizeSelection(car, next, checked ? optionId : undefined);
  const after = viewOf(car, result.ids);
  return {
    ids: result.ids,
    change: changeBetween(car, before, after, result.removed, new Set([optionId])),
  };
}

/** Pick `optionId` in `group` ("" or an unknown id: the group's dealer
 * floor, or nothing), then repair the selection. The previous pick of the
 * group is replaced on purpose, so it isn't reported. */
export function applyGroupPick(
  car: Car,
  selectedIds: ReadonlySet<string>,
  group: string,
  optionId: string,
): SelectionResult {
  const before = viewOf(car, selectedIds);
  const groupOptions = optionsOf(car).filter((o) => o.group === group);
  const chosen =
    groupOptions.find((o) => o.id === optionId) ??
    groupOptions.find((o) => o.required);
  const next = new Set(selectedIds);
  for (const o of groupOptions) next.delete(o.id);
  if (chosen) next.add(chosen.id);
  const result = normalizeSelection(car, next, chosen?.id);
  const after = viewOf(car, result.ids);
  const intended = new Set(groupOptions.map((o) => o.id));
  return {
    ids: result.ids,
    change: changeBetween(car, before, after, result.removed, intended),
  };
}

/** A selection as valid as normalizeSelection makes it: one pick per group,
 * no fitted pair that excludes each other, every requirement fitted, every
 * dealer-required option fitted or replaced within its group. */
export function isValidSelection(
  car: Car,
  selectedIds: ReadonlySet<string>,
): boolean {
  const view = viewOf(car, selectedIds);
  const byId = byIdOf(car);
  const groups = new Set<string>();
  for (const id of view.selected) {
    const g = byId.get(id)!.group;
    if (!g) continue;
    if (groups.has(g)) return false;
    groups.add(g);
  }
  const fitted = [...view.fitted].map((id) => byId.get(id)!);
  for (const a of fitted) {
    if (fitted.some((b) => conflicts(a, b))) return false;
    if (unmetClause(a, view.fitted)) return false;
  }
  for (const o of optionsOf(car)) {
    if (!o.required || view.fitted.has(o.id)) continue;
    if (!(o.group && groups.has(o.group))) return false;
  }
  return true;
}

function nameOf(car: Car, id: string): string {
  return byIdOf(car).get(id)?.name ?? id;
}

/** "Nõuab: A või B" / "Ei sobi: A". */
export function reasonText(car: Car, reason: Reason): string {
  if (reason.kind === "requires")
    return "Nõuab: " + reason.anyOf.map((id) => nameOf(car, id)).join(" või ");
  return "Ei sobi: " + nameOf(car, reason.id);
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** One line for the swap notice, or null when nothing the user had was
 * taken out. "Vahetatud: A → B (ei sobi: M sportpakett)" when a group's pick
 * was replaced by its default, else "Eemaldatud: A (nõuab: …)". */
export function noticeText(car: Car, change: SelectionChange): string | null {
  if (change.removed.length === 0) return null;
  const byId = byIdOf(car);
  const parts = change.removed.map(({ id, reason }) => {
    const group = byId.get(id)?.group;
    const replacement = change.added.find(
      (a) => group !== undefined && byId.get(a.id)?.group === group,
    );
    const why = lowerFirst(reasonText(car, reason));
    return replacement
      ? `Vahetatud: ${nameOf(car, id)} → ${nameOf(car, replacement.id)} (${why})`
      : `Eemaldatud: ${nameOf(car, id)} (${why})`;
  });
  return parts.join(". ") + ".";
}
