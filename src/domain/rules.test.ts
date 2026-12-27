import { describe, expect, it } from "vitest";
import { expandModel } from "./catalogue/expand.ts";
import { defineModel, type RawVariant } from "./catalogue/shared.ts";
import {
  applyGroupPick,
  applyToggle,
  availability,
  effectivePrice,
  isValidSelection,
  normalizeSelection,
  noticeText,
  reasonText,
  viewOf,
} from "./rules.ts";
import type { Car } from "./types.ts";

// A small BMW-like model with the i3's rule shapes, M Sport NOT required, so
// the standard rims and interior can be fitted and swapped.
const model = defineModel({
  id: "rules_t",
  brand: "Test",
  model: "Rules T",
  options: {
    mSport: {
      name: "M sportpakett",
      price: 3960,
      group: "pack",
      contains: ["rimsM", "interiorM", "sportWheel"],
    },
    mSportPro: {
      name: "M Sport Pro",
      price: 7160,
      group: "pack",
      contains: ["rimsM", "interiorM", "mWheel", "glow", "mSeats"],
    },
    rimsStd: { name: "19 standard", price: 0, group: "rims", excludes: ["mSport", "mSportPro"] },
    rimsM: { name: "19 M", price: 0, group: "rims", requires: ["mSport", "mSportPro"] },
    rims21: {
      name: "21 Trigon",
      price: 2251,
      group: "rims",
      priceSource: "ee-config",
      requires: [["mSport", "mSportPro"], ["adaptive"]],
    },
    interiorStd: {
      name: "Essential",
      price: 0,
      group: "interior",
      excludes: ["mSport", "mSportPro", "mSeats"],
    },
    interiorM: { name: "BMW M Black", price: 0, group: "interior", requires: ["mSport", "mSportPro"] },
    contemporary: {
      name: "Contemporary",
      price: 1110,
      group: "interior",
      priceSource: "de-converted",
      priceWith: { mSport: { price: 320, priceSource: "ee-config" }, mSportPro: 320 },
      excludes: ["mSeats"],
    },
    leather: {
      name: "Adelaide",
      price: 1910,
      group: "interior",
      priceSource: "de-converted",
      requires: [["mSport", "mSportPro"], ["mSeats"]],
    },
    sportWheel: { name: "Sport wheel", price: 0, group: "wheel", requires: ["mSport", "mSportPro"] },
    mWheel: {
      name: "M wheel",
      price: 320,
      group: "wheel",
      priceSource: "de-converted",
      priceWith: { mSport: { price: 110, priceSource: "ee-config" } },
    },
    indWheel: {
      name: "Individual wheel",
      price: 270,
      group: "wheel",
      priceSource: "de-converted",
      priceWith: { mSport: 110, mSportPro: 100 },
      requires: ["contemporary"],
    },
    mfSeats: {
      name: "Multifunction seats",
      price: 900,
      group: "seats",
      priceSource: "ee-config",
      includedWith: ["mSportPro"],
      requires: ["interiorM", "contemporary"],
    },
    mSeats: {
      name: "M seats",
      price: 1570,
      group: "seats",
      priceSource: "de-converted",
      requires: ["interiorM", "leather"],
    },
    adaptive: { name: "Adaptive M", price: 890, requires: ["mSport", "mSportPro"] },
    roof: { name: "Panorama roof", price: 1481 },
    frozen: { name: "Frozen", price: 2880, group: "paint", requires: ["roof"] },
    glow: { name: "Iconic Glow", price: 960 },
    park: { name: "Parking Plus", price: 680 },
    parkPro: { name: "Parking Pro", price: 890, contains: ["park"] },
  },
  variants: [],
});
type Key = keyof NonNullable<typeof model.options> & string;
const variant = (patch: Partial<RawVariant<Key>> = {}): RawVariant<Key> => ({
  id: "t",
  name: "Rules T 40",
  basePrice: 60000,
  discount: 0,
  powertrain: "ev",
  fuel: "electric",
  co2: 0,
  mass: 2500,
  powerKw: 200,
  options: { rimsStd: "included", interiorStd: "included" },
  ...patch,
});
const [car] = expandModel(defineModel({ ...model, variants: [variant()] }));
const [requiredCar] = expandModel(
  defineModel({
    ...model,
    variants: [variant({ options: { mSport: "required", rimsStd: "included", interiorStd: "included" } })],
  }),
);
const id = (key: Key) => "t#" + key;
const ids = (...keys: Key[]) => new Set(keys.map(id));
const keysOf = (s: ReadonlySet<string>) => [...s].map((x) => x.split("#")[1]).sort();
const opt = (c: Car, key: Key) => c.options!.find((o) => o.key === key)!;
const base = () => normalizeSelection(car, []).ids;

describe("viewOf and effectivePrice", () => {
  it("fits a tier's content; a same-group pick replaces it", () => {
    const v = viewOf(car, ids("mSport"));
    expect(keysOf(v.fitted)).toEqual(["interiorM", "mSport", "rimsM", "sportWheel"]);
    const picked = viewOf(car, ids("mSport", "mWheel"));
    expect(picked.fitted.has(id("sportWheel"))).toBe(false);
    expect(picked.fitted.has(id("mWheel"))).toBe(true);
  });
  it("a bundled option that clashes with a selected one or loses its requirement drops", () => {
    // Pro bundles M seats; Contemporary excludes them and replaces M Black.
    const v = viewOf(car, ids("mSportPro", "contemporary"));
    expect(v.fitted.has(id("mSeats"))).toBe(false);
    expect(v.fitted.has(id("interiorM"))).toBe(false);
  });
  it("precedence: bundled > includedWith > lowest priceWith > price, with priceSource", () => {
    const pro = viewOf(car, ids("mSportPro", "mfSeats"));
    expect(effectivePrice(opt(car, "glow"), pro)).toMatchObject({
      price: 0,
      via: { kind: "bundled", id: id("mSportPro") },
    });
    expect(effectivePrice(opt(car, "mfSeats"), pro)).toMatchObject({
      price: 0,
      via: { kind: "includedWith", id: id("mSportPro") },
    });
    const sport = viewOf(car, ids("mSport", "mfSeats", "mWheel"));
    expect(effectivePrice(opt(car, "mfSeats"), sport)).toEqual({
      price: 900,
      base: 900,
      priceSource: "ee-config",
    });
    expect(effectivePrice(opt(car, "mWheel"), sport)).toEqual({
      price: 110,
      base: 320,
      priceSource: "ee-config",
      via: { kind: "priceWith", id: id("mSport") },
    });
    // Without M Sport: own price, de-converted (shown as Est.).
    expect(effectivePrice(opt(car, "mWheel"), viewOf(car, ids("mWheel")))).toEqual({
      price: 320,
      base: 320,
      priceSource: "de-converted",
    });
    // A bare-number priceWith inherits the option's source.
    expect(
      effectivePrice(opt(car, "indWheel"), viewOf(car, ids("mSportPro", "contemporary", "indWheel"))),
    ).toMatchObject({ price: 100, priceSource: "de-converted" });
  });
  it("lowest matching priceWith wins; a tie keeps the first declared", () => {
    const c: Car = {
      ...car,
      options: [
        { id: "x#a", key: "a", name: "A", price: 1 },
        { id: "x#b", key: "b", name: "B", price: 1 },
        {
          id: "x#o",
          key: "o",
          name: "O",
          price: 500,
          priceWith: [
            { id: "x#a", price: 200, priceSource: "ee-offer" },
            { id: "x#b", price: 200, priceSource: "ee-config" },
          ],
        },
      ],
    };
    const v = viewOf(c, new Set(["x#a", "x#b", "x#o"]));
    expect(effectivePrice(c.options![2], v)).toMatchObject({ price: 200, priceSource: "ee-offer" });
    c.options![2].priceWith![1].price = 150;
    expect(effectivePrice(c.options![2], v)).toMatchObject({ price: 150, priceSource: "ee-config" });
  });
});

describe("availability and reasonText", () => {
  it("an unmet requirement disables, with its reason", () => {
    const a = availability(opt(car, "rims21"), viewOf(car, base()));
    expect(a).toEqual({
      ok: false,
      reasons: [
        { kind: "requires", anyOf: [id("mSport"), id("mSportPro")] },
        { kind: "requires", anyOf: [id("adaptive")] },
      ],
    });
    if (!a.ok)
      expect(reasonText(car, a.reasons[0])).toBe("Nõuab: M sportpakett või M Sport Pro");
  });
  it("a clash with a dealer-required option disables; with a user pick it swaps", () => {
    const req = viewOf(requiredCar, normalizeSelection(requiredCar, []).ids);
    const a = availability(opt(requiredCar, "rimsStd"), req);
    expect(a).toEqual({ ok: false, reasons: [{ kind: "excludedBy", id: id("mSport") }] });
    if (!a.ok) expect(reasonText(requiredCar, a.reasons[0])).toBe("Ei sobi: M sportpakett");
    // Not required: M Sport is offered and would replace the standard rims.
    const b = availability(opt(car, "mSport"), viewOf(car, base()));
    expect(b).toEqual({ ok: true, replaces: [id("rimsStd"), id("interiorStd")] });
  });
});

describe("applyToggle / applyGroupPick", () => {
  it("standard selection: the €0 defaults of each group", () => {
    expect(keysOf(base())).toEqual(["interiorStd", "rimsStd"]);
  });
  it("picking M Sport swaps 19 standard → 19 M and reports it", () => {
    const r = applyGroupPick(car, base(), "pack", id("mSport"));
    expect(keysOf(r.ids)).toEqual(["mSport"]);
    expect(keysOf(viewOf(car, r.ids).fitted)).toContain("rimsM");
    expect(r.change.removed).toEqual([
      { id: id("rimsStd"), reason: { kind: "excludedBy", id: id("mSport") } },
      { id: id("interiorStd"), reason: { kind: "excludedBy", id: id("mSport") } },
    ]);
    expect(r.change.added.map((a) => a.id)).toEqual([id("rimsM"), id("interiorM")]);
    expect(noticeText(car, r.change)).toBe(
      "Vahetatud: 19 standard → 19 M (ei sobi: M sportpakett). Vahetatud: Essential → BMW M Black (ei sobi: M sportpakett).",
    );
  });
  it("taking M Sport off brings the standard defaults back", () => {
    const on = applyGroupPick(car, base(), "pack", id("mSport")).ids;
    const off = applyGroupPick(car, on, "pack", "");
    expect(keysOf(off.ids)).toEqual(["interiorStd", "rimsStd"]);
    expect(off.change.removed).toEqual([]);
    expect(noticeText(car, off.change)).toBeNull();
  });
  it("a group pick replaces a bundled default: M wheel replaces the sport wheel at 110 €", () => {
    const on = applyGroupPick(car, base(), "pack", id("mSport")).ids;
    const r = applyGroupPick(car, on, "wheel", id("mWheel"));
    const v = viewOf(car, r.ids);
    expect(v.fitted.has(id("sportWheel"))).toBe(false);
    expect(effectivePrice(opt(car, "mWheel"), v).price).toBe(110);
    expect(r.change.removed).toEqual([]);
  });
  it("cascades: adaptive off → 21 rims off → back to the package rims, with a notice", () => {
    let s = applyGroupPick(car, base(), "pack", id("mSport")).ids;
    s = applyToggle(car, s, id("adaptive"), true).ids;
    s = applyGroupPick(car, s, "rims", id("rims21")).ids;
    expect(s.has(id("rims21"))).toBe(true);
    const r = applyToggle(car, s, id("adaptive"), false);
    expect(r.ids.has(id("rims21"))).toBe(false);
    expect(viewOf(car, r.ids).fitted.has(id("rimsM"))).toBe(true);
    expect(r.change.removed).toEqual([
      { id: id("rims21"), reason: { kind: "requires", anyOf: [id("adaptive")] } },
    ]);
    expect(noticeText(car, r.change)).toBe(
      "Vahetatud: 21 Trigon → 19 M (nõuab: Adaptive M).",
    );
  });
  it("roof off → Frozen paint off, back to the default paint", () => {
    let s = applyToggle(car, base(), id("roof"), true).ids;
    s = applyGroupPick(car, s, "paint", id("frozen")).ids;
    const r = applyToggle(car, s, id("roof"), false);
    expect(r.ids.has(id("frozen"))).toBe(false);
    expect(noticeText(car, r.change)).toBe("Eemaldatud: Frozen (nõuab: Panorama roof).");
  });
  it("multifunction seats: free with Pro, 900 € again with M Sport", () => {
    let s = applyGroupPick(car, base(), "pack", id("mSportPro")).ids;
    s = applyGroupPick(car, s, "seats", id("mfSeats")).ids;
    expect(effectivePrice(opt(car, "mfSeats"), viewOf(car, s)).price).toBe(0);
    s = applyGroupPick(car, s, "pack", id("mSport")).ids;
    expect(s.has(id("mfSeats"))).toBe(true);
    expect(effectivePrice(opt(car, "mfSeats"), viewOf(car, s)).price).toBe(900);
  });
  it("Pro → M Sport takes out a pick that needed Pro's M seats, with a notice", () => {
    let s = applyGroupPick(car, base(), "pack", id("mSportPro")).ids;
    s = applyGroupPick(car, s, "interior", id("leather")).ids;
    expect(s.has(id("leather"))).toBe(true);
    const r = applyGroupPick(car, s, "pack", id("mSport"));
    expect(r.ids.has(id("leather"))).toBe(false);
    expect(noticeText(car, r.change)).toBe(
      "Vahetatud: Adelaide → BMW M Black (nõuab: M seats).",
    );
  });
  it("picking a conflicting option swaps the user's own pick out", () => {
    let s = applyGroupPick(car, base(), "pack", id("mSportPro")).ids;
    // Contemporary excludes the M seats; Pro bundles them but bundled
    // options yield to a selection.
    s = applyGroupPick(car, s, "interior", id("contemporary")).ids;
    expect(viewOf(car, s).fitted.has(id("mSeats"))).toBe(false);
    s = applyGroupPick(car, s, "seats", id("mSeats")).ids;
    // M seats now selected: they need M Black or Adelaide, so Contemporary
    // (which excludes them) went first, and the interior is M Black again.
    expect(s.has(id("contemporary"))).toBe(false);
    expect(viewOf(car, s).fitted.has(id("interiorM"))).toBe(true);
  });
  it("normalize is idempotent and stays within the pass cap on every single change", () => {
    const options = car.options!;
    const starts = [base(), applyGroupPick(car, base(), "pack", id("mSportPro")).ids];
    for (const start of starts) {
      for (const o of options) {
        const r = o.group
          ? applyGroupPick(car, start, o.group, o.id)
          : applyToggle(car, start, o.id, !start.has(o.id));
        expect(isValidSelection(car, r.ids), o.key).toBe(true);
        const again = normalizeSelection(car, r.ids);
        expect(keysOf(again.ids), o.key).toEqual(keysOf(r.ids));
        expect(again.passes).toBeLessThan(options.length + 2);
      }
    }
  });
});
