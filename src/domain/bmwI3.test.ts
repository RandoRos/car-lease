// The BMW i3 (#36 reference import) against the sources it was built from:
// the owner's Inchcape offers and configure.bmw.ee totals. Plus the rules
// engine run over every real car.
import { describe, expect, it } from "vitest";
import { cars } from "./cars.ts";
import { mainPrices } from "./__fixtures__/mainPrices.ts";
import { optionsForPreset, totalOptionsPrice } from "./options.ts";
import { presets } from "./presets.ts";
import { discountedBase, totalPrice } from "./pricing.ts";
import {
  applyGroupPick,
  applyToggle,
  effectivePrice,
  isValidSelection,
  normalizeSelection,
  viewOf,
} from "./rules.ts";
import { computeTaxFor } from "./tax.ts";
import { taxConfig } from "./taxConfig.ts";
import type { Car } from "./types.ts";

const car = (id: string) => cars.find((c) => c.id === id)!;
const preset = (id: string) => presets.find((p) => p.id === id)!;
const pick = (c: Car, keys: string[]) => c.options!.filter((o) => keys.includes(o.key));
const regTax = (c: Car) => computeTaxFor(c, taxConfig.registration);

describe("BMW i3 vs the Estonian offers", () => {
  // Offer: Hind kokku (base + M sportpakett 3 960 €) − Soodustus = Soodushind
  // Teile; the registration tax comes on top (configure.bmw.ee: 540 / 770 €).
  it.each([
    ["i3_40", 61400, 3960, 14260, 51100, 540],
    ["i3_50", 66900, 3960, 15260, 55600, 770],
  ])("%s required preset = offer %i + %i − %i = %i, + reg %i", (id, base, options, discount, offer, reg) => {
    const c = car(id);
    const opts = optionsForPreset(c, preset("required"));
    expect(c.basePrice).toBe(base);
    expect(c.discount).toBe(discount);
    expect(totalOptionsPrice(c, opts)).toBe(options);
    expect(discountedBase(c) + totalOptionsPrice(c, opts)).toBe(offer);
    expect(regTax(c)).toBe(reg);
    expect(totalPrice(c, opts, taxConfig)).toBe(offer + reg);
  });
  it("required and recommended keep main's options price and total (no recommended flags yet)", () => {
    for (const id of ["i3_40", "i3_50"])
      for (const p of ["required", "recommended"]) {
        const opts = optionsForPreset(car(id), preset(p));
        expect(totalOptionsPrice(car(id), opts)).toBe(mainPrices[id][p].optionsPrice);
        expect(totalPrice(car(id), opts, taxConfig)).toBe(mainPrices[id][p].totalPrice);
      }
  });
});

describe("BMW i3 vs configure.bmw.ee totals (no dealer discount)", () => {
  const configTotal = (c: Car, keys: string[]) =>
    c.basePrice + totalOptionsPrice(c, pick(c, keys)) + regTax(c);
  it.each([
    ["i3_40", ["mSport"], 65900],
    ["i3_40", ["mSportPro"], 69100],
    ["i3_50", ["mSport"], 71631], // net base 53 952 × 1.24 = 66 900.48
    ["i3_50", ["mSportPro"], 74830],
  ])("%s %j = %i € (±1)", (id, keys, total) => {
    expect(Math.abs(configTotal(car(id), keys) - total)).toBeLessThanOrEqual(1);
  });
  it("the owner's fully optioned i3 50 link: 16 842 € of options, 84 512 € in total", () => {
    const c = car("i3_50");
    const keys = [
      "mMetallicPaint", // C89 1 110
      "rims21Style1067", // 3T5 2 251
      "contemporaryDigitalWhite", // SFI7 320
      "multifunctionSeats", // 4FM 900
      "mSport", // 337 3 960 (the summary's remainder)
      "innovationPackage", // 7EW 1 980
      "adaptiveMSuspension", // 2VF 890
      "parkingAssistantPro", // 5DW 890
      "panoramaRoof", // 408 1 481
      "powerTailgate", // 316 470
      "iconicGlow", // 3DP 960
      "heatedWheel", // 248 340
      "digitalPremium", // 6D5 510
      "acChargingPro", // 4U6 780
    ];
    const ids = new Set(pick(c, keys).map((o) => o.id));
    expect(isValidSelection(c, ids)).toBe(true);
    expect(totalOptionsPrice(c, pick(c, keys))).toBe(16842);
    expect(configTotal(c, keys)).toBe(84512);
  });
  it("M steering wheel: 110 € with M Sport (configurator), bundled in Pro", () => {
    const c = car("i3_40");
    let ids = normalizeSelection(c, []).ids;
    ids = applyGroupPick(c, ids, "steeringWheel", "i3_40#mWheel").ids;
    const wheel = c.options!.find((o) => o.key === "mWheel")!;
    expect(effectivePrice(wheel, viewOf(c, ids))).toMatchObject({ price: 110, priceSource: "ee-config" });
    ids = applyGroupPick(c, ids, "bmwPackage", "i3_40#mSportPro").ids;
    expect(effectivePrice(wheel, viewOf(c, ids)).price).toBe(0);
  });
});

describe("BMW i3 presets", () => {
  it("required fits the M sportpakett with its rims, interior and wheel; the standard ones are out", () => {
    const c = car("i3_40");
    const ids = new Set(optionsForPreset(c, preset("required")).map((o) => o.id));
    expect([...viewOf(c, ids).fitted].map((id) => id.split("#")[1]).sort()).toEqual([
      "interiorMBlack",
      "mSport",
      "rims19Style1061",
      "sportWheel",
    ]);
  });
  it("full: top item per group that fits, nothing that needs a missing option", () => {
    expect(optionsForPreset(car("i3_50"), preset("full")).map((o) => o.key)).toEqual([
      "mMetallicPaint",
      "rims21Style1067",
      "individualLeatherAdelaide",
      "mSportSeats",
      "mSportPro",
      "innovationPackage",
      "adaptiveMSuspension",
      "highwayCityAssistant",
      "parkingAssistantPlus",
      "parkingAssistantPro",
      "panoramaRoof",
      "powerTailgate",
      "sunProtectionGlass",
      "iconicGlow",
      "towHitch",
      "rearSeatHeating",
      "heatedWheel",
      "digitalPremium",
      "acChargingPro",
    ]);
    expect(totalOptionsPrice(car("i3_50"), optionsForPreset(car("i3_50"), preset("full")))).toBe(23692);
  });
});

describe("rules over every real car (exhaustive single changes)", () => {
  it("every car × preset × single toggle or group pick gives a valid, stable selection within the pass cap", () => {
    let checked = 0;
    for (const c of cars) {
      const options = c.options ?? [];
      for (const p of presets) {
        const start = new Set(optionsForPreset(c, p).map((o) => o.id));
        for (const o of options) {
          const r = o.group
            ? applyGroupPick(c, start, o.group, o.id)
            : applyToggle(c, start, o.id, !start.has(o.id));
          expect(isValidSelection(c, r.ids), `${c.id} @ ${p.id}: ${o.key}`).toBe(true);
          const again = normalizeSelection(c, r.ids);
          expect([...again.ids].sort(), `${c.id} @ ${p.id}: ${o.key}`).toEqual([...r.ids].sort());
          expect(again.passes).toBeLessThan(options.length + 2);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
  });
});
