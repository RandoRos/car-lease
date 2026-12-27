// Pure catalogue validator. No fs, no Vite: everything that depends on the
// environment (public/ file list, model files on disk, today's date) comes in
// through `ctx`, so each rule can be unit-tested with synthetic data.
// validateModels checks the model files as written; validateCatalogue checks
// the Car[] that expandModel makes of them.
import type { OptionSection } from "../sections.ts";
import {
  CAR_IMAGE_DIR,
  IMAGE_EXTS,
  IMAGE_PRESETS,
  imageDirOf,
  isLocalImagePathFor,
} from "../imageFiles.ts";
import type {
  Car,
  CarOption,
  Fuel,
  ImagePreset,
  Powertrain,
  PriceSource,
} from "../types.ts";
import type {
  ConditionalModelPrice,
  ModelOption,
  RawModel,
  VariantOptionPatch,
} from "./shared.ts";
import { requiresClauses } from "./expand.ts";
import { optionsForPreset } from "../options.ts";
import { presets } from "../presets.ts";
import { isValidSelection, normalizeSelection } from "../rules.ts";

export type Rule =
  | "unique-car-id"
  | "required-fields"
  | "ranges"
  | "contains-exists"
  | "group-registered"
  | "group-single-required"
  | "local-image-exists"
  | "image-local-only"
  | "image-source-path"
  | "image-unique-across-cars"
  | "source-format"
  | "catalogue-files"
  | "option-id-format"
  | "ev-zero-co2"
  | "powertrain-fuel"
  | "model-ev-mix"
  | "model-shape"
  | "unique-model-id"
  | "unique-model-name"
  | "option-key-format"
  | "override-key-exists"
  | "override-format"
  | "override-conflict"
  | "unique-code"
  | "rule-key-exists"
  | "rule-self"
  | "rule-conflict"
  | "price-source"
  | "rule-ids-exist"
  | "requires-satisfiable"
  | "required-compatible"
  | "preset-valid";

export interface Problem {
  rule: Rule;
  /** Car id, or the model id for a model-file rule. */
  carId: string;
  /** Field path inside the car, e.g. "co2", "images.full", "options[8].name",
   * or inside the model file, e.g. "variants[1].options.rims19". */
  path: string;
  message: string;
}

export interface CatalogueContext {
  groupLabels: Record<string, string>;
  sections: OptionSection[];
  /** Files under public/, as the app references them ("/images/x.jpg"). */
  publicFiles: ReadonlySet<string>;
  /** ISO "YYYY-MM-DD"; `source.retrieved` may not be later than this. */
  today: string;
}

const POWERTRAINS: readonly Powertrain[] = ["ice", "phev", "ev"];
const FUELS: readonly Fuel[] = ["petrol", "diesel", "phev", "electric"];
const PRESETS = IMAGE_PRESETS;

// fuel drives the badge and powertrain drives the tax mass threshold; a
// mismatch means one of them was copied from a neighbour and not updated.
const FUELS_FOR: Record<Powertrain, readonly Fuel[]> = {
  ev: ["electric"],
  phev: ["phev"],
  ice: ["petrol", "diesel"],
};

// Heuristic bounds that catch unit mistakes (kg vs t, € vs k€). täismass of
// today's passenger cars sits well inside 1000–4000 kg; raise on purpose if a
// real car exceeds it.
const MASS_MIN = 1000;
const MASS_MAX = 4000;
const BASE_RATE_MAX = 10;

/** Folder name for a brand: lowercase, spaces → "-" ("Mercedes-Benz" → "mercedes-benz"). */
export function brandSlug(brand: string): string {
  return brand.trim().toLowerCase().replace(/\s+/g, "-");
}

const isText = (v: unknown): v is string =>
  typeof v === "string" && v.trim() !== "";
const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

function isHttpsUrl(v: unknown): boolean {
  if (typeof v !== "string") return false;
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
}

function isRealIsoDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function validateCatalogue(
  cars: readonly Car[],
  ctx: CatalogueContext,
): Problem[] {
  const problems: Problem[] = [];
  const add = (rule: Rule, carId: string, path: string, message: string) =>
    problems.push({ rule, carId, path, message });

  const idCounts = new Map<string, number>();
  for (const car of cars) idCounts.set(car.id, (idCounts.get(car.id) ?? 0) + 1);
  const reportedDup = new Set<string>();
  for (const car of cars) {
    if ((idCounts.get(car.id) ?? 0) > 1 && !reportedDup.has(car.id)) {
      reportedDup.add(car.id);
      add(
        "unique-car-id",
        car.id,
        "id",
        `car id "${car.id}" is used ${idCounts.get(car.id)} times`,
      );
    }
  }

  const sectionGroups = new Set(ctx.sections.flatMap((s) => s.groups ?? []));
  // url → the first car that uses it, for image-unique-across-cars.
  const imageOwner = new Map<
    string,
    { carId: string; dir: string; path: string }
  >();
  const seenOptionIds = new Set<string>();

  for (const car of cars) {
    const id = isText(car.id) ? car.id : "<missing id>";

    // required-fields
    for (const key of ["id", "brand", "name"] as const) {
      if (!isText(car[key]))
        add("required-fields", id, key, `${key} must be a non-empty string`);
    }
    for (const key of [
      "basePrice",
      "discount",
      "co2",
      "mass",
      "powerKw",
    ] as const) {
      if (!isNum(car[key]))
        add("required-fields", id, key, `${key} must be a finite number`);
    }
    if (!POWERTRAINS.includes(car.powertrain)) {
      add(
        "required-fields",
        id,
        "powertrain",
        `powertrain must be one of ${POWERTRAINS.join("|")}`,
      );
    }
    if (!FUELS.includes(car.fuel)) {
      add(
        "required-fields",
        id,
        "fuel",
        `fuel must be one of ${FUELS.join("|")}`,
      );
    }

    // ranges (only for values that are numbers; required-fields covers the rest)
    if (isNum(car.co2) && car.co2 < 0)
      add("ranges", id, "co2", `co2 ${car.co2} must be ≥ 0`);
    if (isNum(car.mass) && (car.mass < MASS_MIN || car.mass > MASS_MAX)) {
      add(
        "ranges",
        id,
        "mass",
        `mass ${car.mass} kg is outside ${MASS_MIN}–${MASS_MAX} (täismass in kg?)`,
      );
    }
    if (isNum(car.basePrice) && car.basePrice <= 0) {
      add("ranges", id, "basePrice", `basePrice ${car.basePrice} must be > 0`);
    }
    if (isNum(car.powerKw) && car.powerKw <= 0) {
      add("ranges", id, "powerKw", `powerKw ${car.powerKw} must be > 0`);
    }
    if (
      isNum(car.discount) &&
      isNum(car.basePrice) &&
      (car.discount < 0 || car.discount >= car.basePrice)
    ) {
      add(
        "ranges",
        id,
        "discount",
        `discount ${car.discount} must be ≥ 0 and < basePrice ${car.basePrice}`,
      );
    }
    for (const key of ["mtpl", "kasko"] as const) {
      const v = car[key];
      if (v !== undefined && !(isNum(v) && v >= 0))
        add("ranges", id, key, `${key} ${v} must be a number ≥ 0`);
    }
    (car.kaskoOffers ?? []).forEach((v, i) => {
      if (!(isNum(v) && v >= 0))
        add(
          "ranges",
          id,
          `kaskoOffers[${i}]`,
          `kasko offer ${v} must be a number ≥ 0`,
        );
    });
    if (
      car.baseRate !== undefined &&
      !(
        isNum(car.baseRate) &&
        car.baseRate >= 0 &&
        car.baseRate <= BASE_RATE_MAX
      )
    ) {
      add(
        "ranges",
        id,
        "baseRate",
        `baseRate ${car.baseRate} must be 0–${BASE_RATE_MAX} (percent)`,
      );
    }

    // consistency
    if (car.powertrain === "ev" && isNum(car.co2) && car.co2 !== 0) {
      add("ev-zero-co2", id, "co2", `an ev must have co2 0, got ${car.co2}`);
    }
    if (
      POWERTRAINS.includes(car.powertrain) &&
      FUELS.includes(car.fuel) &&
      !FUELS_FOR[car.powertrain].includes(car.fuel)
    ) {
      add(
        "powertrain-fuel",
        id,
        "fuel",
        `powertrain "${car.powertrain}" needs fuel ${FUELS_FOR[car.powertrain].join("|")}, got "${car.fuel}"`,
      );
    }

    // options
    const options = car.options ?? [];
    const optionIds = new Set(options.map((o) => o.id));
    const groupsChecked = new Set<string>();
    const firstRequiredByGroup = new Map<string, number>();
    options.forEach((option, i) => {
      const at = `options[${i}]`;

      if (!isText(option.key) || option.id !== `${car.id}#${option.key}`) {
        add(
          "option-id-format",
          id,
          `${at}.id`,
          `option id "${option.id}" should be "${car.id}#<key>" with key "${option.key}"`,
        );
      }
      if (seenOptionIds.has(option.id)) {
        add(
          "option-id-format",
          id,
          `${at}.id`,
          `option id "${option.id}" is not unique`,
        );
      }
      seenOptionIds.add(option.id);

      if (!isText(option.name))
        add(
          "required-fields",
          id,
          `${at}.name`,
          "option name must be a non-empty string",
        );
      if (!(isNum(option.price) && option.price >= 0)) {
        add(
          "ranges",
          id,
          `${at}.price`,
          `option price ${option.price} must be a number ≥ 0`,
        );
      }

      // `contains` holds option ids of the same car.
      (option.contains ?? []).forEach((ref, j) => {
        if (ref === option.id) {
          add(
            "contains-exists",
            id,
            `${at}.contains[${j}]`,
            `"${option.name}" contains itself`,
          );
        } else if (!optionIds.has(ref)) {
          add(
            "contains-exists",
            id,
            `${at}.contains[${j}]`,
            `"${ref}" is not an option id of ${id}`,
          );
        }
      });

      if (option.group !== undefined) {
        const g = option.group;
        if (!groupsChecked.has(g)) {
          groupsChecked.add(g);
          const missing: string[] = [];
          if (!Object.hasOwn(ctx.groupLabels, g)) missing.push("groupLabels");
          if (!sectionGroups.has(g))
            missing.push("any optionSections[].groups");
          if (missing.length) {
            add(
              "group-registered",
              id,
              `${at}.group`,
              `group "${g}" is missing from ${missing.join(" and ")} in sections.ts`,
            );
          }
        }
        if (option.required) {
          const firstReq = firstRequiredByGroup.get(g);
          if (firstReq === undefined) firstRequiredByGroup.set(g, i);
          else {
            add(
              "group-single-required",
              id,
              `${at}.required`,
              `group "${g}" already has required options[${firstReq}]; a mutually-exclusive group can require only one`,
            );
          }
        }
      }
    });

    checkCarRules(car, options, optionIds, (rule, path, message) =>
      add(rule, id, path, message),
    );
    // images
    const dir = imageDirOf({ id, imageDir: car.imageDir });
    const carUrls = new Map<string, string>(); // url → first path in this car
    for (const preset of PRESETS) {
      const src = car.images?.[preset];
      if (src === undefined || src === "") continue;
      const path = `images.${preset}`;
      // The app must never hotlink: CDN configurator URLs expire (#10).
      if (!src.startsWith("/") || src.startsWith("//")) {
        add(
          "image-local-only",
          id,
          path,
          `images.${preset} must be a local /images/… path; put the URL in imageSources.${preset} and run npm run images:fetch`,
        );
      } else if (!ctx.publicFiles.has(src)) {
        add("local-image-exists", id, path, `${src} does not exist in public/`);
      }
      if (!carUrls.has(src)) carUrls.set(src, path);
    }

    // image-source-path: a downloaded image and its source URL travel
    // together, so the file can always be re-fetched and the script knows
    // where the app expects it.
    for (const preset of PRESETS) {
      const src = car.imageSources?.[preset];
      const img = car.images?.[preset];
      const path = `images.${preset}`;
      const expected = `${CAR_IMAGE_DIR}/${dir}/${preset}.<${IMAGE_EXTS.join("|")}>`;
      if (src === undefined || src === "") {
        if (img?.startsWith(CAR_IMAGE_DIR + "/")) {
          add(
            "image-source-path",
            id,
            path,
            `${img} is a downloaded image but imageSources.${preset} is missing`,
          );
        }
      } else if (img === undefined || img === "") {
        // Disabled cars aren't downloaded; set images when re-enabling.
        if (!car.disabled) {
          add(
            "image-source-path",
            id,
            path,
            `imageSources.${preset} is set but images.${preset} is not; run npm run images:fetch and set it to ${expected}`,
          );
        }
      } else if (!isLocalImagePathFor(img, dir, preset)) {
        add(
          "image-source-path",
          id,
          path,
          `images.${preset} "${img}" should be ${expected} to match imageSources.${preset}`,
        );
      }
    }

    // source-format
    if (car.source !== undefined) {
      if (!isHttpsUrl(car.source.url)) {
        add(
          "source-format",
          id,
          "source.url",
          `source.url "${car.source.url}" must be an https URL`,
        );
      }
      if (!isRealIsoDate(car.source.retrieved)) {
        add(
          "source-format",
          id,
          "source.retrieved",
          `source.retrieved "${car.source.retrieved}" must be a real YYYY-MM-DD date`,
        );
      } else if (car.source.retrieved > ctx.today) {
        add(
          "source-format",
          id,
          "source.retrieved",
          `source.retrieved ${car.source.retrieved} is in the future`,
        );
      }
    }
    if (car.imageSources !== undefined) {
      for (const [key, url] of Object.entries(car.imageSources)) {
        const path = `imageSources.${key}`;
        if (!PRESETS.includes(key as ImagePreset)) {
          add(
            "source-format",
            id,
            path,
            `imageSources key "${key}" must be one of ${PRESETS.join("|")}`,
          );
        }
        if (!isHttpsUrl(url))
          add(
            "source-format",
            id,
            path,
            `imageSources.${key} must be an https URL`,
          );
        else if (!carUrls.has(url)) carUrls.set(url, path);
      }
    }

    // image-unique-across-cars: the same car may reuse an image across
    // presets, and variants share their model's images (one imageDir); two
    // other cars sharing one is a copy-paste leftover.
    for (const [url, path] of carUrls) {
      const owner = imageOwner.get(url);
      if (owner === undefined) imageOwner.set(url, { carId: id, dir, path });
      else if (owner.dir !== dir) {
        add(
          "image-unique-across-cars",
          id,
          path,
          `same image as ${owner.carId}.${owner.path}`,
        );
      }
    }
  }

  return problems;
}

/** A model module found on disk, `path` relative to catalogue/ ("bmw/i3.ts"). */
export interface ModelFile {
  path: string;
  model: { id: string; brand: string };
}

export interface ModelContext {
  /** Model files on disk. Omit to skip the catalogue-files rule. */
  modelFiles?: ModelFile[];
}

const MODEL_ID = /^[a-z0-9_]+$/;
// Integer-like keys would be listed first by Object.entries, out of
// declaration order; a leading lowercase letter rules them out.
const OPTION_KEY = /^[a-z][A-Za-z0-9]*$/;
const AVAILABILITY = ["required", "included", "unavailable"];
const PATCH_FIELDS: readonly (keyof VariantOptionPatch)[] = [
  "price",
  "required",
  "included",
  "recommended",
  "description",
  "priceSource",
  "priceWith",
  "includedWith",
];
const PRICE_SOURCES: readonly PriceSource[] = [
  "ee-config",
  "ee-offer",
  "de-converted",
];

export function validateModels(
  models: readonly RawModel[],
  ctx: ModelContext = {},
): Problem[] {
  const problems: Problem[] = [];
  const add = (rule: Rule, modelId: string, path: string, message: string) =>
    problems.push({ rule, carId: modelId, path, message });

  const idCounts = new Map<string, number>();
  for (const m of models) idCounts.set(m.id, (idCounts.get(m.id) ?? 0) + 1);
  // car id → model that defines it, for unique-model-id.
  const carOwner = new Map<string, string>();
  for (const m of models) {
    for (const v of m.variants ?? []) {
      if (!carOwner.has(v.id)) carOwner.set(v.id, m.id);
    }
  }
  const reportedDup = new Set<string>();
  const firstByName = new Map<string, string>();

  for (const model of models) {
    const id = isText(model.id) ? model.id : "<missing id>";
    const variants = model.variants ?? [];

    // model-shape
    if (!MODEL_ID.test(model.id ?? "")) {
      add(
        "model-shape",
        id,
        "id",
        `model id "${model.id}" must match ${MODEL_ID}`,
      );
    }
    if (!isText(model.brand)) {
      add("model-shape", id, "brand", "brand must be a non-empty string");
    }
    if (variants.length === 0) {
      add("model-shape", id, "variants", "a model needs at least one variant");
    }
    if (variants.length > 1 && !isText(model.model)) {
      add(
        "model-shape",
        id,
        "model",
        `model (the shared display name) must be set with ${variants.length} variants`,
      );
    }

    // unique-model-id: model ids and car ids both name image folders.
    if ((idCounts.get(model.id) ?? 0) > 1 && !reportedDup.has(model.id)) {
      reportedDup.add(model.id);
      add(
        "unique-model-id",
        id,
        "id",
        `model id "${model.id}" is used ${idCounts.get(model.id)} times`,
      );
    }
    const owner = carOwner.get(model.id);
    if (owner !== undefined && owner !== model.id) {
      add(
        "unique-model-id",
        id,
        "id",
        `model id "${model.id}" is a car id in model ${owner}`,
      );
    }

    // unique-model-name: carry-over treats brand + model as one model, so
    // it must be one file.
    if (isText(model.model)) {
      const key = model.brand + "\u0000" + model.model;
      const first = firstByName.get(key);
      if (first === undefined) firstByName.set(key, id);
      else {
        add(
          "unique-model-name",
          id,
          "model",
          `model "${model.model}" is already defined in model ${first}`,
        );
      }
    }

    // options
    const options = model.options ?? {};
    const keys = new Set(Object.keys(options));
    // unique-code: the code maps a configurator row back to one key.
    const keyByCode = new Map<string, string>();
    for (const [key, option] of Object.entries(options)) {
      if (option.code === undefined) continue;
      const first = keyByCode.get(option.code);
      if (first === undefined) keyByCode.set(option.code, key);
      else
        add(
          "unique-code",
          id,
          `options.${key}.code`,
          `code "${option.code}" is already used by options.${first}`,
        );
    }
    for (const [key, option] of Object.entries(options)) {
      if (!OPTION_KEY.test(key)) {
        add(
          "option-key-format",
          id,
          `options.${key}`,
          `option key "${key}" must match ${OPTION_KEY}`,
        );
      }
      checkModelOptionRules(id, key, option, options, (rule, path, message) =>
        add(rule, id, path, message),
      );
      (option.contains ?? []).forEach((ref, j) => {
        const at = `options.${key}.contains[${j}]`;
        if (ref === key) {
          add("contains-exists", id, at, `"${key}" contains itself`);
        } else if (!keys.has(ref)) {
          add(
            "contains-exists",
            id,
            at,
            `"${ref}" is not an option key of ${id}`,
          );
        }
      });
    }

    // overrides
    variants.forEach((variant, vi) => {
      for (const [key, override] of Object.entries(variant.options ?? {})) {
        const at = `variants[${vi}].options.${key}`;
        if (!keys.has(key)) {
          add(
            "override-key-exists",
            id,
            at,
            `"${key}" is not an option key of ${id}`,
          );
        }
        if (typeof override === "string") {
          if (!AVAILABILITY.includes(override)) {
            add(
              "override-format",
              id,
              at,
              `override "${override}" must be ${AVAILABILITY.join("|")} or an object`,
            );
          }
          continue;
        }
        if (typeof override !== "object" || override === null) {
          add(
            "override-format",
            id,
            at,
            "override must be a string or an object",
          );
          continue;
        }
        for (const field of Object.keys(override)) {
          if (!PATCH_FIELDS.includes(field as keyof VariantOptionPatch)) {
            add(
              "override-format",
              id,
              `${at}.${field}`,
              `"${field}" can't be overridden per variant (allowed: ${PATCH_FIELDS.join(", ")})`,
            );
          }
        }
        if (
          override.price !== undefined &&
          !(isNum(override.price) && override.price >= 0)
        ) {
          add(
            "override-format",
            id,
            `${at}.price`,
            `price ${override.price} must be a number ≥ 0`,
          );
        }
        for (const flag of ["required", "included", "recommended"] as const) {
          const v = override[flag];
          if (v !== undefined && typeof v !== "boolean") {
            add(
              "override-format",
              id,
              `${at}.${flag}`,
              `${flag} must be a boolean`,
            );
          }
        }
        if (override.description !== undefined && !isText(override.description)) {
          add(
            "override-format",
            id,
            `${at}.description`,
            "description must be a non-empty string",
          );
        }
        // "included" means standard at price 0, so a price or a dealer
        // requirement next to it contradicts it.
        if (
          override.included === true &&
          (override.required === true || override.price !== undefined)
        ) {
          add(
            "override-conflict",
            id,
            at,
            "included can't be combined with required: true or a price",
          );
        }
        const modelOption = options[key];
        if (modelOption !== undefined)
          checkPatchRules(at, key, modelOption, override, keys, (rule, path, message) =>
            add(rule, id, path, message),
          );
      }
      for (const [key, override] of Object.entries(variant.options ?? {})) {
        if (options[key]?.hidden === true && override !== "unavailable") {
          add(
            "override-conflict",
            id,
            `variants[${vi}].options.${key}`,
            `options.${key} is hidden, so this override has no effect`,
          );
        }
      }
    });

    // model-ev-mix: the owner's rule for #8 is that fully electric cars are
    // their own model (the iX3 is not an X3), so a model's variants are either
    // all ev or all ICE/PHEV. Disabled variants count too, so re-enabling one
    // can't break the rule.
    const first = variants[0];
    variants.forEach((variant, vi) => {
      if (vi === 0) return;
      if ((variant.powertrain === "ev") !== (first.powertrain === "ev")) {
        add(
          "model-ev-mix",
          id,
          `variants[${vi}].powertrain`,
          `${variant.powertrain} ${variant.id} next to ${first.powertrain} ${first.id}; an ev must be its own model`,
        );
      }
    });
  }

  // catalogue-files: a model file that isn't in the ordered list in cars.ts
  // would silently never show up.
  if (ctx.modelFiles) {
    const fileIds = new Set<string>();
    for (const file of ctx.modelFiles) {
      const { id, brand } = file.model;
      fileIds.add(id);
      const expected = `${brandSlug(brand)}/${id}.ts`;
      if (file.path !== expected) {
        add(
          "catalogue-files",
          id,
          "file",
          `catalogue/${file.path} should be catalogue/${expected}`,
        );
      }
      if (!idCounts.has(id)) {
        add(
          "catalogue-files",
          id,
          "file",
          `catalogue/${file.path} is not in the ordered model list in cars.ts`,
        );
      }
    }
    for (const model of models) {
      if (!fileIds.has(model.id)) {
        add(
          "catalogue-files",
          model.id,
          "file",
          `no catalogue/<brand>/${model.id}.ts file exports this model`,
        );
      }
    }
  }
  return problems;
}

// --- Option rules (#36) ------------------------------------------------------
type AddRule = (rule: Rule, path: string, message: string) => void;
function isPriceSource(v: unknown): v is PriceSource {
  return PRICE_SOURCES.includes(v as PriceSource);
}
function checkConditionalPrice(
  at: string,
  value: ConditionalModelPrice | undefined,
  add: AddRule,
): PriceSource | undefined {
  if (typeof value === "number") {
    if (!(isNum(value) && value >= 0))
      add("price-source", at, `conditional price ${value} must be a number ≥ 0`);
    return undefined;
  }
  if (typeof value !== "object" || value === null) {
    add("price-source", at, "conditional price must be a number or { price, priceSource }");
    return undefined;
  }
  if (!(isNum(value.price) && value.price >= 0))
    add("price-source", `${at}.price`, `conditional price ${value.price} must be a number ≥ 0`);
  if (!isPriceSource(value.priceSource))
    add(
      "price-source",
      `${at}.priceSource`,
      `priceSource "${value.priceSource}" must be ${PRICE_SOURCES.join("|")}`,
    );
  return value.priceSource;
}
/** Model-file rules for one option: keys exist, no self reference, no
 * contradictions, price sources well-formed. */
function checkModelOptionRules(
  modelId: string,
  key: string,
  option: ModelOption,
  options: Record<string, ModelOption>,
  add: AddRule,
): void {
  const at = `options.${key}`;
  const keyExists = (ref: string, path: string) => {
    if (ref === key) add("rule-self", path, `"${key}" refers to itself`);
    else if (!Object.hasOwn(options, ref))
      add("rule-key-exists", path, `"${ref}" is not an option key of ${modelId}`);
  };
  const clauses = requiresClauses(option.requires);
  const flat = option.requires !== undefined && !Array.isArray(option.requires[0]);
  clauses.forEach((clause, ci) =>
    clause.forEach((ref, j) =>
      keyExists(ref, flat ? `${at}.requires[${j}]` : `${at}.requires[${ci}][${j}]`),
    ),
  );
  (option.excludes ?? []).forEach((ref, j) => keyExists(ref, `${at}.excludes[${j}]`));
  (option.includedWith ?? []).forEach((ref, j) =>
    keyExists(ref, `${at}.includedWith[${j}]`),
  );
  for (const ref of Object.keys(option.priceWith ?? {}))
    keyExists(ref, `${at}.priceWith.${ref}`);
  // rule-conflict
  const required = new Set(clauses.flat());
  for (const ref of option.excludes ?? []) {
    if (required.has(ref))
      add("rule-conflict", `${at}.excludes`, `"${ref}" is both required and excluded`);
    if ((options[ref]?.contains ?? []).includes(key))
      add("rule-conflict", `${at}.excludes`, `excludes "${ref}", a tier that contains it`);
  }
  for (const ref of option.includedWith ?? []) {
    if (option.priceWith && Object.hasOwn(option.priceWith, ref))
      add("rule-conflict", `${at}.includedWith`, `"${ref}" is in both includedWith and priceWith`);
  }
  for (const ref of [...(option.includedWith ?? []), ...Object.keys(option.priceWith ?? {})]) {
    if ((options[ref]?.contains ?? []).includes(key))
      add(
        "rule-conflict",
        at,
        `"${ref}" contains it, so a price linked to "${ref}" never applies`,
      );
  }
  clauses.forEach((clause, ci) => {
    if (
      option.group !== undefined &&
      clause.length > 0 &&
      clause.every((ref) => options[ref]?.group === option.group)
    )
      add(
        "rule-conflict",
        `${at}.requires`,
        `clause ${ci} names only options of its own group "${option.group}", which can never be fitted together`,
      );
  });
  // price-source
  if (option.priceSource !== undefined && !isPriceSource(option.priceSource))
    add(
      "price-source",
      `${at}.priceSource`,
      `priceSource "${option.priceSource}" must be ${PRICE_SOURCES.join("|")}`,
    );
  const sources: (PriceSource | undefined)[] = [option.priceSource];
  for (const [ref, value] of Object.entries(option.priceWith ?? {}))
    sources.push(checkConditionalPrice(`${at}.priceWith.${ref}`, value, add));
  // Owner rule (#36): paint prices are never converted from BMW.de.
  if (option.group === "paint" && sources.includes("de-converted"))
    add("price-source", at, "a paint price is never de-converted; use an Estonian price or leave it out");
  if (option.hidden !== undefined && option.hidden !== true)
    add("override-format", `${at}.hidden`, "hidden must be true or left out");
  if (option.hidden === true && option.required === true)
    add("override-conflict", at, "a hidden option can't be required");
}
/** Variant patch rules: price fields well-formed, keys exist, a new price
 * carries its source. */
function checkPatchRules(
  at: string,
  key: string,
  option: ModelOption,
  patch: VariantOptionPatch,
  keys: ReadonlySet<string>,
  add: AddRule,
): void {
  if (patch.priceSource !== undefined && !isPriceSource(patch.priceSource))
    add(
      "price-source",
      `${at}.priceSource`,
      `priceSource "${patch.priceSource}" must be ${PRICE_SOURCES.join("|")}`,
    );
  if (
    patch.price !== undefined &&
    option.priceSource !== undefined &&
    patch.priceSource === undefined
  )
    add(
      "price-source",
      `${at}.priceSource`,
      `sets a price on an option with priceSource "${option.priceSource}"; set priceSource too`,
    );
  const refCheck = (ref: string, path: string) => {
    if (ref === key) add("rule-self", path, `"${key}" refers to itself`);
    else if (!keys.has(ref)) add("rule-key-exists", path, `"${ref}" is not an option key`);
  };
  (patch.includedWith ?? []).forEach((ref, j) => refCheck(ref, `${at}.includedWith[${j}]`));
  const sources: (PriceSource | undefined)[] = [patch.priceSource];
  for (const [ref, value] of Object.entries(patch.priceWith ?? {})) {
    refCheck(ref, `${at}.priceWith.${ref}`);
    sources.push(checkConditionalPrice(`${at}.priceWith.${ref}`, value, add));
  }
  if (option.group === "paint" && sources.includes("de-converted"))
    add("price-source", at, "a paint price is never de-converted; use an Estonian price or leave it out");
}
/** Expanded-car rules: ids exist, clauses satisfiable, dealer-required
 * options consistent with each other. */
function checkCarRules(
  car: Car,
  options: readonly CarOption[],
  optionIds: ReadonlySet<string>,
  add: AddRule,
): void {
  const byId = new Map(options.map((o) => [o.id, o]));
  options.forEach((option, i) => {
    const at = `options[${i}]`;
    const idExists = (ref: string, path: string) => {
      if (ref === option.id) add("rule-ids-exist", path, `"${option.name}" refers to itself`);
      else if (!optionIds.has(ref))
        add("rule-ids-exist", path, `"${ref}" is not an option id of ${car.id}`);
    };
    (option.requires ?? []).forEach((clause, ci) => {
      if (clause.length === 0)
        add(
          "requires-satisfiable",
          `${at}.requires[${ci}]`,
          `"${option.name}" needs one of options this variant doesn't offer; mark it "unavailable" here`,
        );
      clause.forEach((ref, j) => idExists(ref, `${at}.requires[${ci}][${j}]`));
    });
    (option.excludes ?? []).forEach((ref, j) => idExists(ref, `${at}.excludes[${j}]`));
    (option.includedWith ?? []).forEach((ref, j) =>
      idExists(ref, `${at}.includedWith[${j}]`),
    );
    (option.priceWith ?? []).forEach((entry, j) => {
      idExists(entry.id, `${at}.priceWith[${j}].id`);
      if (!(isNum(entry.price) && entry.price >= 0))
        add("ranges", `${at}.priceWith[${j}].price`, `conditional price ${entry.price} must be a number ≥ 0`);
    });
  });
  // preset-valid: every preset is a selection the rules accept as is, so
  // applying it never shows a repaired (different) configuration.
  if (options.length) {
    for (const preset of presets) {
      const ids = new Set(optionsForPreset(car, preset).map((o) => o.id));
      const again = normalizeSelection(car, ids).ids;
      const stable = again.size === ids.size && [...ids].every((x) => again.has(x));
      if (!isValidSelection(car, ids) || !stable)
        add(
          "preset-valid",
          `presets.${preset.id}`,
          `the "${preset.id}" preset is not a valid, stable selection under the option rules`,
        );
    }
  }
  // required-compatible: dealer-required options are always fitted, so they
  // must fit together and their own requirements must hold without a user
  // pick.
  const required = options.filter((o) => o.required);
  const base = new Set<string>();
  for (const o of options) {
    if (o.required || o.price === 0) base.add(o.id);
    if (o.required) for (const c of o.contains ?? []) base.add(c);
  }
  required.forEach((r) => {
    const at = `options[${options.indexOf(r)}]`;
    for (const other of required) {
      if (other === r) continue;
      if ((r.excludes ?? []).includes(other.id))
        add("required-compatible", `${at}.excludes`, `dealer-required "${r.name}" excludes dealer-required "${other.name}"`);
    }
    (r.requires ?? []).forEach((clause, ci) => {
      if (clause.length && !clause.some((ref) => base.has(ref)))
        add(
          "required-compatible",
          `${at}.requires[${ci}]`,
          `dealer-required "${r.name}" needs one of ${clause.map((ref) => byId.get(ref)?.name ?? ref).join(" | ")}, which is not fitted by default`,
        );
    });
  });
}
