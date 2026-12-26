// Domain types for the car-lease configurator. Derived from the data
// contracts documented in CLAUDE.md (cars, options, tax, rates).

export type Powertrain = "ice" | "phev" | "ev";
export type Fuel = "petrol" | "diesel" | "phev" | "electric";

export interface CarOption {
  /** Stable id assigned at load time as "<carId>#<key>". */
  id: string;
  /** The model option key (catalogue/shared.ts ModelOption). Variant
   * carry-over matches on it, and (later) shared URLs encode it. */
  key: string;
  name: string;
  price: number;
  /** Manufacturer option code, e.g. BMW SA "337" (M Sportpaket). Not shown. */
  code?: string;
  /** Mutually-exclusive dropdown group id (e.g. "paint", "rims"). */
  group?: string;
  /** Dealer-required — always on, not toggleable. */
  required?: boolean;
  /** Included by the "recommended" preset. */
  recommended?: boolean;
  /** Standard on this variant (a model option the variant marks
   * "included"): price 0, so it is locked on, and labelled "Standard". */
  standard?: true;
  /** Ids of this car's options bundled into this tier; they don't
   * double-charge. Ids, not names: names may repeat within a car. */
  contains?: string[];
  description?: string;
  /** Explicit section override (rarely needed). */
  section?: string;
}

export interface CarImages {
  required?: string;
  recommended?: string;
  full?: string;
}

/** Where a car's price/spec figures were read from. */
export interface CarSource {
  /** Official configurator, price list or spec sheet (https). */
  url: string;
  /** Day the figures were read, ISO "YYYY-MM-DD". */
  retrieved: string;
  /** Free text: build code, dealer quote no., anything the URL doesn't show. */
  note?: string;
}

/** "required" | "recommended" | "full", the same keys as CarImages. */
export type ImagePreset = keyof CarImages;

/** Original manufacturer configurator URL for each preset image.
 * `npm run images:fetch` downloads these into
 * public/images/cars/<carId>/<preset>.<ext>; `images` points at those local
 * files, so the app never hotlinks and the source stays on record. */
export type CarImageSources = Partial<Record<ImagePreset, string>>;

export interface Car {
  id: string;
  brand: string;
  name: string;
  /** Model this car is a variant of, e.g. "BMW X3" for "BMW X3 M50". Cars
   * with the same brand + model share one picker card with a variant
   * dropdown (domain/models.ts). Must match exactly across variants; never
   * mix "ev" with non-ev powertrains under one model. Omit for a standalone
   * car. */
  model?: string;
  /** Hide this car from the model picker and comparison without deleting it.
   * Filtered out by `activeCars` in domain/cars.ts. */
  disabled?: boolean;
  basePrice: number;
  discount: number;
  powertrain: Powertrain;
  fuel: Fuel;
  co2: number;
  mass: number;
  powerKw: number;
  /** Dealer interest spread in percent; effective rate = baseRate + euribor3m. */
  baseRate?: number;
  /** Liikluskindlustus (mandatory liability), annual €. Defaults to 0. */
  mtpl?: number;
  /** Kasko (comprehensive), MONTHLY €. Defaults to 0. Ignored when
   * `kaskoOffers` is set — then the monthly kasko is the average of the
   * offers. Annual kasko = monthly × 12. See domain/insurance.ts. */
  kasko?: number;
  /** Multiple kasko quotes as MONTHLY €. The app averages them; the mean is
   * the monthly kasko and feeds insurance / TCO / totalOverTerm (× 12). */
  kaskoOffers?: number[];
  /** Preview image crop width — number (percent) or CSS width string. */
  cropWidth?: number | string;
  /** Preview crop anchor — "left" | "center" | any CSS object-position. */
  cropAnchor?: string;
  images?: CarImages;
  options?: CarOption[];
  /** Where the price/spec figures came from. Optional: older cars predate it. */
  source?: CarSource;
  /** Configurator URL per preset image (see CarImageSources). */
  imageSources?: CarImageSources;
  /** Folder under /images/cars/ that holds this car's images. Defaults to
   * `id`; expandModel sets it to the model id when the images come from the
   * model, so variants share one set of files. */
  imageDir?: string;
}

/** One marginal CO2 bracket: `rate` applies to the portion at/above `from`. */
export interface Co2Bracket {
  from: number;
  rate: number;
}

export interface MassConfig {
  rate: number;
  /** Max mass charge in €: one cap for all powertrains, or one per powertrain. */
  cap: number | Record<Powertrain, number>;
  threshold: Record<Powertrain, number>;
}

/** Config for one tax (registration or annual). */
export interface TaxRule {
  base: number;
  co2Brackets: Co2Bracket[];
  mass: MassConfig;
}

export interface TaxConfig {
  registration: TaxRule;
  annual: TaxRule;
}

export interface Rates {
  euribor3m: number;
  euribor3mUpdated: string;
  euribor3mSource?: string;
}

export interface Preset {
  id: string;
  label: string;
  includes: (option: CarOption) => boolean;
  /** "last" picks the top-tier item in each mutually-exclusive group. */
  groupPick?: "last";
}

export interface CurrentCar {
  label: string;
  monthlyPayment: number;
  annualTax: number;
  /** Liikluskindlustus (MTPL), annual €. */
  mtpl: number;
  /** Kasko (comprehensive), MONTHLY €. Annualized as × 12 for totals. */
  kasko: number;
  fuelPerMonth: number;
  maintenancePerMonth: number;
  otherPerMonth: number;
}

/** Lease parameters the user controls via sliders. */
export interface LeaseParams {
  downpaymentPercent: number;
  interestRate: number;
  residualPercent: number;
  leaseTerm: number;
}
