// Pure parser for a configure.bmw.ee summary page (#36), as the text nodes
// scripts/bmw-ee-config.mjs reads from it (shadow DOM included, in document
// order). The page lists every resolved option by code with its Estonian
// price or status, the net base price, VAT, registration tax and total. The
// script does the browser IO; everything that can be tested without a
// browser lives here. Erasable TS only: the script loads it through Node's
// type stripping.

/** Status text next to a row, normalised. A row can carry a status AND a
 * price (the 21" rims read "Kuulub valitud paketi sisse" next to 2 251 €,
 * and the 2 251 € is charged), so price is never inferred from status. */
export type RowStatus =
  | "seeria" // "Seeria lisavarustus": standard equipment
  | "kuulub-paketti" // "Kuulub valitud paketi sisse": part of the chosen line/package
  | "osa-paketist" // "Osa paketist": content of an option package
  | `other:${string}`;

export interface SummaryContent {
  code: string;
  raw: string;
  name: string;
}

export interface SummaryRow {
  /** Price-list SA-Nr.: "S0337" → "337", "P0C89" → "C89", "FSFI7" → "SFI7". */
  code: string;
  raw: string;
  name: string;
  /** Top-level heading: Välimus, Interjöör, Lisavarustus. */
  section: string;
  /** Sub-heading inside Lisavarustus (Disain, Varustuse paketid, …). */
  subsection?: string;
  status?: RowStatus;
  /** € incl. 24 % VAT, as shown. */
  price: number;
  /** Package rows list their content codes (Innovatsiooni pakett). */
  contents?: SummaryContent[];
}

export interface SummaryTotals {
  /** "Baashind", € without VAT. */
  baseNet: number;
  /** "Valitud lisavarustus", € without VAT. */
  optionsNet: number;
  /** "Käibemaks (24%)". */
  vat: number;
  /** "Registreerimismaks". */
  registration: number;
  /** "Hind kokku". */
  total: number;
}

export interface SummaryDerived {
  /** round(baseNet × 1.24): compare with the offer's base price (±1 €). */
  baseGross: number;
  optionsGross: number;
  /** Sum of the deduplicated row prices. */
  rowsSum: number;
  /** optionsGross − rowsSum: the line/package in the header (M Sportpakett)
   * is not a row, so its price is this remainder. */
  packageRemainder: number;
  /** baseNet + optionsNet + vat + registration − total; |…| ≤ 2 € is OK. */
  totalsDiff: number;
}

export interface SummaryTech {
  powerKw?: number;
  co2?: number;
  /** kWh/100 km, combined (WLTP). */
  energyKwh100?: number;
  /** "Tühimass EL", kg. */
  emptyMassEu?: number;
  /** "Lubatud koormus", kg: equals the price list's Zulässiges
   * Gesamtgewicht (täismass) on the i3. Reported, not used blindly. */
  permittedMass?: number;
}

export interface Summary {
  carName?: string;
  /** Line / package header under the car name ("M Sportpakett"). */
  header?: string;
  configidUrl?: string;
  rows: SummaryRow[];
  totals: SummaryTotals;
  derived: SummaryDerived;
  tech: SummaryTech;
  warnings: string[];
}

export class SummaryStructureError extends Error {
  constructor(message: string) {
    super("structure changed: " + message);
    this.name = "SummaryStructureError";
  }
}

const VAT = 1.24;
const CODE_PAREN = /^\(([A-Z0-9]{4,6})\)$/;
const PRICE = /^-?[\d\s\u00a0\u202f.]+\s*€$/;
const STATUSES: Record<string, RowStatus> = {
  "Seeria lisavarustus": "seeria",
  "Kuulub valitud paketi sisse": "kuulub-paketti",
  "Osa paketist": "osa-paketist",
};
const SECTION_END = "Mootor / tehnilised andmed.";
const PRICE_HEADING = "Hinnaülevaade.";

/** Configurator code → price-list SA-Nr. */
export function normalizeCode(raw: string): string {
  if (/^[SP]0/.test(raw)) return raw.slice(2);
  if (raw.startsWith("F")) return raw.slice(1);
  return raw;
}

const isPrice = (t: string | undefined): t is string =>
  t !== undefined && PRICE.test(t.trim());

/** "1 110 €" (with NBSPs) → 1110. */
export function parseEuro(text: string): number {
  const digits = text.replace(/[^\d-]/g, "");
  if (!/^-?\d+$/.test(digits)) throw new SummaryStructureError(`"${text}" is not a € amount`);
  return Number(digits);
}

function numberIn(text: string | undefined, re: RegExp): number | undefined {
  const m = text?.match(re);
  return m ? Number(m[1].replace(",", ".")) : undefined;
}

export function parseSummary(tokens: readonly string[]): Summary {
  const t = tokens.map((s) => s.replace(/\s+/g, " ").trim());
  const warnings: string[] = [];
  const priceAt = t.indexOf(PRICE_HEADING);
  if (priceAt < 0) throw new SummaryStructureError(`no "${PRICE_HEADING}" block`);
  const firstHeading = t.findIndex((_, i) => t[i + 1] === "Muuda");
  const end = t.indexOf(SECTION_END);
  const stop = end > firstHeading ? end : priceAt;
  const rows: SummaryRow[] = [];
  const seen = new Set<string>();
  let section = "";
  let subsection: string | undefined;
  for (let i = Math.max(firstHeading, 0); i < stop; i++) {
    if (t[i + 1] === "Muuda") {
      section = t[i];
      subsection = undefined;
      i++;
      continue;
    }
    const m = t[i + 1]?.match(CODE_PAREN);
    if (!(m && t[i + 2] === "#" && t[i + 3] === m[1])) {
      // A loose label between rows is a sub-heading.
      if (!isPrice(t[i]) && !(t[i] in STATUSES)) subsection = t[i];
      continue;
    }
    const raw = m[1];
    const row: SummaryRow = {
      code: normalizeCode(raw),
      raw,
      name: t[i],
      section,
      price: 0,
    };
    if (subsection) row.subsection = subsection;
    let j = i + 4;
    const contents: SummaryContent[] = [];
    while (j < stop && !isPrice(t[j])) {
      const c = t[j + 1]?.match(CODE_PAREN);
      if (c && t[j + 2] !== "#") {
        contents.push({ code: normalizeCode(c[1]), raw: c[1], name: t[j] });
        j += 2;
        continue;
      }
      if (row.status === undefined) {
        const known = STATUSES[t[j]];
        row.status = known ?? `other:${t[j]}`;
        if (!known) warnings.push(`${row.code}: unknown status "${t[j]}"`);
        j++;
        continue;
      }
      break;
    }
    if (!isPrice(t[j])) {
      warnings.push(`${row.code}: no price after "${row.name}"`);
      i = j - 1;
      continue;
    }
    row.price = parseEuro(t[j]);
    if (contents.length) row.contents = contents;
    if (!seen.has(row.code)) {
      seen.add(row.code);
      rows.push(row);
    }
    i = j;
  }
  if (rows.length === 0) throw new SummaryStructureError("no option rows");
  const amountAfter = (label: (s: string) => boolean, name: string): number => {
    const k = t.findIndex((s, idx) => idx > priceAt && label(s));
    if (k < 0 || !isPrice(t[k + 1]))
      throw new SummaryStructureError(`no "${name}" in "${PRICE_HEADING}"`);
    return parseEuro(t[k + 1]);
  };
  const totals: SummaryTotals = {
    baseNet: amountAfter((s) => s === "Baashind", "Baashind"),
    optionsNet: amountAfter((s) => s === "Valitud lisavarustus", "Valitud lisavarustus"),
    vat: amountAfter((s) => s.startsWith("Käibemaks"), "Käibemaks"),
    registration: amountAfter((s) => s === "Registreerimismaks", "Registreerimismaks"),
    total: amountAfter((s) => s === "Hind kokku", "Hind kokku"),
  };
  const rowsSum = rows.reduce((sum, r) => sum + r.price, 0);
  const optionsGross = Math.round(totals.optionsNet * VAT);
  const derived: SummaryDerived = {
    baseGross: Math.round(totals.baseNet * VAT),
    optionsGross,
    rowsSum,
    packageRemainder: optionsGross - rowsSum,
    totalsDiff:
      totals.baseNet + totals.optionsNet + totals.vat + totals.registration - totals.total,
  };
  const after = (label: string) => {
    const k = t.indexOf(label);
    return k < 0 ? undefined : t[k + 1];
  };
  const tech: SummaryTech = {};
  const put = <K extends keyof SummaryTech>(key: K, v: number | undefined) => {
    if (v !== undefined && Number.isFinite(v)) tech[key] = v;
  };
  put("powerKw", numberIn(after("Süsteemi sooritusvõime"), /(\d+)\s*kW/));
  put("co2", numberIn(after("-heide (kombineeritud)"), /(\d+(?:,\d+)?)\s*g\/km/));
  put("energyKwh100", numberIn(after("Energia tarbimine (kombineeritud)"), /(\d+(?:,\d+)?)\s*kWh/));
  put("emptyMassEu", numberIn(after("Tühimass EL"), /(\d+)\s*kg/));
  put("permittedMass", numberIn(after("Lubatud koormus"), /(\d+)\s*kg/));
  const back = t.indexOf("Tagasi konfiguratsiooni juurde");
  const summary: Summary = { rows, totals, derived, tech, warnings };
  if (back >= 0) {
    summary.carName = t[back + 1];
    if (t[back + 2] && t[back + 2] !== "Hind kokku") summary.header = t[back + 2];
  }
  const configid = t.find((s) => /^https:\/\/configure\.bmw\.ee\/[^/]+\/configid\//.test(s));
  if (configid) summary.configidUrl = configid;
  return summary;
}

// --- Links -------------------------------------------------------------------

const HOST = "configure.bmw.ee";

/** null if `url` is a configure.bmw.ee configure or configid link, else why
 * not. Any other host is refused: the tool reads only these pages. */
export function linkProblem(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return `"${url}" is not a URL`;
  }
  if (u.protocol !== "https:" || u.hostname !== HOST)
    return `only https://${HOST}/ links are read, got ${u.protocol}//${u.hostname}`;
  if (!/^\/[a-z]{2}_[A-Z]{2}\/(configure|configid|summary)\//.test(u.pathname))
    return `expected …/<locale>/configure/<model>/<variant>/<codes> or …/configid/<id>, got ${u.pathname}`;
  return null;
}

export interface LinkCodes {
  model: string;
  variant: string;
  /** Raw configurator codes, as in the link (FSGSW, P0300, S0337). */
  codes: string[];
}

/** Model, variant and codes of a configure/summary link; null for a
 * configid short link (it holds no codes). */
export function codesFromUrl(url: string): LinkCodes | null {
  const m = new URL(url).pathname.match(
    /^\/[a-z]{2}_[A-Z]{2}\/(?:configure|summary)\/([^/]+)\/([^/]+)(?:\/([^/]*))?/,
  );
  if (!m) return null;
  const codes = (m[3] ?? "").split(",").map((c) => decodeURIComponent(c).trim()).filter(Boolean);
  return { model: m[1], variant: m[2], codes };
}

/** --model NA0G50 --variant 31JB --codes FSGSW,P0C89,S0337 → a link. */
export function buildConfigureUrl(link: LinkCodes, locale = "et_EE"): string {
  for (const part of [link.model, link.variant, ...link.codes])
    if (!/^[A-Z0-9]+$/.test(part)) throw new RangeError(`"${part}" is not a configurator code`);
  return `https://${HOST}/${locale}/configure/${link.model}/${link.variant}/${link.codes.join(",")}`;
}

/** Requested vs resolved codes, normalised: what BMW's resolver added
 * (package content, replacements) and dropped (excluded combinations). */
export function codeDiff(
  requested: readonly string[],
  resolved: readonly string[],
): { added: string[]; dropped: string[] } {
  const req = new Set(requested.map(normalizeCode));
  const res = new Set(resolved.map(normalizeCode));
  return {
    added: [...res].filter((c) => !req.has(c)).sort(),
    dropped: [...req].filter((c) => !res.has(c)).sort(),
  };
}

// --- Report ------------------------------------------------------------------

export interface SummaryImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface ReportInput {
  inputUrl: string;
  finalUrl: string;
  retrieved: string;
  summary: Summary;
  requested: string[];
  resolved: string[];
  images: SummaryImage[];
}

const STATUS_TEXT: Record<string, string> = {
  seeria: "seeria",
  "kuulub-paketti": "kuulub-paketti",
  "osa-paketist": "osa-paketist",
};

/** Plain-text report the tool prints per link. */
export function formatReport(r: ReportInput): string {
  const s = r.summary;
  const out: string[] = [];
  out.push(`== ${s.carName ?? "?"}${s.header ? " · " + s.header : ""}`);
  out.push(`input:    ${r.inputUrl}`);
  out.push(`resolved: ${r.finalUrl}`);
  if (s.configidUrl) out.push(`configid: ${s.configidUrl}`);
  out.push(`read:     ${r.retrieved}`);
  const diff = codeDiff(r.requested, r.resolved);
  out.push(`codes requested (${r.requested.length}): ${r.requested.map(normalizeCode).join(",") || "-"}`);
  out.push(`codes resolved (${r.resolved.length}): ${r.resolved.map(normalizeCode).join(",") || "-"}`);
  out.push(`  added:   ${diff.added.join(",") || "-"}`);
  out.push(`  dropped: ${diff.dropped.join(",") || "-"}`);
  out.push("");
  out.push(["code", "raw", "EE €", "status", "section", "name"].join("\t"));
  for (const row of s.rows) {
    const status = row.status ? (STATUS_TEXT[row.status] ?? row.status) : "-";
    const section = row.section + (row.subsection ? " / " + row.subsection : "");
    out.push([row.code, row.raw, String(row.price), status, section, row.name].join("\t"));
    for (const c of row.contents ?? []) out.push(["", c.code, "", "content", "", "  " + c.name].join("\t"));
  }
  out.push("");
  const tt = s.totals;
  const d = s.derived;
  out.push(`Baashind ${tt.baseNet} net → ${d.baseGross} gross`);
  out.push(`Valitud lisavarustus ${tt.optionsNet} net → ${d.optionsGross} gross; rows ${d.rowsSum}; package remainder ${d.packageRemainder}${s.header ? " (" + s.header + ")" : ""}`);
  out.push(`Käibemaks ${tt.vat} · Registreerimismaks ${tt.registration} · Hind kokku ${tt.total} · check ${d.totalsDiff >= 0 ? "+" : ""}${d.totalsDiff} €`);
  const tech = s.tech;
  out.push(
    `tech: ${tech.powerKw ?? "?"} kW · CO2 ${tech.co2 ?? "?"} g/km · ${tech.energyKwh100 ?? "?"} kWh/100 km · Tühimass EL ${tech.emptyMassEu ?? "?"} kg · Lubatud koormus ${tech.permittedMass ?? "?"} kg (täismass candidate)`,
  );
  out.push(`images (${r.images.length}):`);
  for (const img of r.images)
    out.push(`  ${img.width ?? "?"}x${img.height ?? "?"} ${img.alt ? JSON.stringify(img.alt) + " " : ""}${img.url}`);
  for (const w of s.warnings) out.push(`WARN ${w}`);
  return out.join("\n");
}
