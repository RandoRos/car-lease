import { describe, expect, it } from "vitest";
import {
  buildConfigureUrl,
  codeDiff,
  codesFromUrl,
  formatReport,
  linkProblem,
  normalizeCode,
  parseEuro,
  parseSummary,
  SummaryStructureError,
} from "./bmwEeSummary.ts";
import { i3_40ProSummary, i3_50Summary } from "./__fixtures__/bmwEeSummary.ts";

describe("parseSummary (i3 50 owner link, 2026-12-26)", () => {
  const s = parseSummary(i3_50Summary);
  const row = (code: string) => s.rows.find((r) => r.code === code);
  it("reads the header, configid and every option row once", () => {
    expect(s.carName).toBe("BMW i3 50 xDrive");
    expect(s.header).toBe("M Sportpakett");
    expect(s.configidUrl).toBe("https://configure.bmw.ee/et_EE/configid/xxxxxxxx");
    const codes = s.rows.map((r) => r.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.slice(0, 4)).toEqual(["C89", "3T5", "SFI7", "7EW"]);
  });
  it("keeps price and status apart (3T5 is 'in the package' and still costs 2 251 €)", () => {
    expect(row("3T5")).toMatchObject({ status: "kuulub-paketti", price: 2251, section: "Välimus" });
    expect(row("C89")).toMatchObject({ price: 1110, raw: "P0C89" });
    expect(row("C89")!.status).toBeUndefined();
    expect(row("SFI7")).toMatchObject({ price: 320, raw: "FSFI7", section: "Interjöör" });
    expect(row("4T2")).toMatchObject({ status: "seeria", price: 0 });
    expect(row("534")).toMatchObject({ status: "osa-paketist", price: 0 });
    expect(row("4UR")!.status).toBeUndefined();
  });
  it("lists a package row's content codes", () => {
    expect(row("7EW")).toMatchObject({
      price: 1980,
      subsection: "Varustuse paketid",
      contents: [
        { code: "617", raw: "S0617", name: "BMW 3D Head-Up Display" },
        { code: "534", raw: "S0534", name: "Automaatne kliimaseade" },
        { code: "674", raw: "S0674", name: "Hi-Fi helisüsteem Harman/Kardon" },
      ],
    });
  });
  it("totals add up and the M Sport package is the remainder", () => {
    expect(s.totals).toEqual({
      baseNet: 53952,
      optionsNet: 13582,
      vat: 16208,
      registration: 770,
      total: 84512,
    });
    expect(s.derived).toEqual({
      baseGross: 66900,
      optionsGross: 16842,
      rowsSum: 12882,
      packageRemainder: 3960,
      totalsDiff: 0,
    });
  });
  it("reads the tech data", () => {
    expect(s.tech).toEqual({
      powerKw: 345,
      co2: 0,
      energyKwh100: 14.6,
      emptyMassEu: 2280,
      permittedMass: 2710,
    });
    expect(s.warnings).toEqual([]);
  });
});

describe("parseSummary (i3 40 M Sport Pro)", () => {
  const s = parseSummary(i3_40ProSummary);
  it("Pro is the header; 70B and 3DP are €0 rows; remainder 7160 €", () => {
    expect(s.header).toBe("M Sport Pro pakett");
    expect(s.rows.find((r) => r.code === "70B")).toMatchObject({ price: 0 });
    expect(s.rows.find((r) => r.code === "70B")!.status).toBeUndefined();
    expect(s.rows.find((r) => r.code === "711")).toMatchObject({ status: "kuulub-paketti" });
    expect(s.derived.packageRemainder).toBe(7160);
    expect(s.derived.baseGross).toBe(61400);
    expect(s.totals.total).toBe(69100);
    expect(s.tech.permittedMass).toBe(2595);
  });
});

describe("parseSummary failures", () => {
  it("an empty page or a page without rows is 'structure changed'", () => {
    expect(() => parseSummary([])).toThrow(SummaryStructureError);
    expect(() => parseSummary(["Välimus", "Muuda", "Hinnaülevaade."])).toThrow(/no option rows/);
  });
  it("an unknown status is kept verbatim with a warning", () => {
    const tokens = [
      "Välimus",
      "Muuda",
      "Thing",
      "(S0123)",
      "#",
      "S0123",
      "Uus staatus",
      "10 €",
      "Hinnaülevaade.",
      "Baashind",
      "100 €",
      "Valitud lisavarustus",
      "8 €",
      "Käibemaks (24%)",
      "26 €",
      "Registreerimismaks",
      "0 €",
      "Hind kokku",
      "134 €",
    ];
    const s = parseSummary(tokens);
    expect(s.rows).toEqual([
      { code: "123", raw: "S0123", name: "Thing", section: "Välimus", status: "other:Uus staatus", price: 10 },
    ]);
    expect(s.warnings).toEqual(['123: unknown status "Uus staatus"']);
  });
});

describe("codes and links", () => {
  it("normalises configurator codes to price-list SA-Nr.", () => {
    expect(["S0337", "S03SL", "P0C89", "P0300", "FSFI7", "FSGSW", "S07EW"].map(normalizeCode)).toEqual([
      "337",
      "3SL",
      "C89",
      "300",
      "SFI7",
      "SGSW",
      "7EW",
    ]);
    expect(parseEuro("1\u00a0110\u00a0€")).toBe(1110);
  });
  it("accepts only configure.bmw.ee links", () => {
    expect(linkProblem("https://configure.bmw.ee/et_EE/configure/NA0G50/31JB/FSGSW,P0300,S0337")).toBeNull();
    expect(linkProblem("https://configure.bmw.ee/et_EE/configid/6hgvraf9")).toBeNull();
    expect(linkProblem("https://configure.bmw.de/de_DE/configure/NA0G50/31JB/S0337")).toMatch(/only https/);
    expect(linkProblem("http://configure.bmw.ee/et_EE/configid/x")).toMatch(/only https/);
    expect(linkProblem("https://configure.bmw.ee/et_EE/other")).toMatch(/expected/);
    expect(linkProblem("not a url")).toMatch(/not a URL/);
  });
  it("builds a --codes link and reads codes back", () => {
    const url = buildConfigureUrl({ model: "NA0G50", variant: "31JB", codes: ["FSGSW", "P0C89", "S0337", "S02VF"] });
    expect(url).toBe("https://configure.bmw.ee/et_EE/configure/NA0G50/31JB/FSGSW,P0C89,S0337,S02VF");
    expect(codesFromUrl(url)).toEqual({ model: "NA0G50", variant: "31JB", codes: ["FSGSW", "P0C89", "S0337", "S02VF"] });
    expect(codesFromUrl("https://configure.bmw.ee/et_EE/configid/x")).toBeNull();
    expect(() => buildConfigureUrl({ model: "NA0G50", variant: "31JB", codes: ["S0337/../x"] })).toThrow(RangeError);
  });
  it("diffs requested and resolved codes (the resolver's rule cross-check)", () => {
    // M Sport + 3SC + 70B requested: 3SC is excluded by M Sport and 2XH is
    // replaced by the M wheel; package content comes in.
    expect(
      codeDiff(["S0337", "S03SC", "S070B"], ["S0337", "S070B", "S03SL", "FSGSW", "S03M1"]),
    ).toEqual({ added: ["3M1", "3SL", "SGSW"], dropped: ["3SC"] });
  });
  it("formats a report with the rows, totals and diff", () => {
    const text = formatReport({
      inputUrl: "https://configure.bmw.ee/et_EE/configid/xxxxxxxx",
      finalUrl: "https://configure.bmw.ee/et_EE/summary/NA0G50/51JB/P0C89,S03T5",
      retrieved: "2026-12-27",
      summary: parseSummary(i3_50Summary),
      requested: [],
      resolved: ["P0C89", "S03T5"],
      images: [{ url: "https://prod.cosy.bmw.cloud/x", width: 1200, height: 675, alt: "BMW" }],
    });
    expect(text).toContain("== BMW i3 50 xDrive · M Sportpakett");
    expect(text).toContain("3T5\tS03T5\t2251\tkuulub-paketti\tVälimus");
    expect(text).toContain("package remainder 3960 (M Sportpakett)");
    expect(text).toContain("check +0 €");
    expect(text).toContain("1200x675");
  });
});
