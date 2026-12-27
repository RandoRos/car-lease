import type { Car, CarOption, LeaseParams, Preset, TaxConfig } from "./types.ts";
import { computeTaxFor } from "./tax.ts";
import { optionsForPreset, totalOptionsPrice } from "./options.ts";
import { insuranceFor, type CarInsurance } from "./insurance.ts";
import { effectiveInterestRate } from "./rates.ts";

export function discountedBase(car: Car): number {
  return car.basePrice - car.discount;
}

// Total price the lessee pays for = discounted base + options +
// Registreerimistasu (one-off registration tax). This drives the lease calc —
// downpayment %, residual %, financed amount, and monthly payment all key off
// this number. Aastamaks (annual tax) is NOT included here — it's recurring.
export function totalPrice(
  car: Car,
  selectedOptions: CarOption[],
  taxConfig?: TaxConfig,
): number {
  const base = discountedBase(car) + totalOptionsPrice(car, selectedOptions);
  const regTax = taxConfig ? computeTaxFor(car, taxConfig.registration) : 0;
  return base + regTax;
}

// Standard lease formula (money-factor method).
// depreciationFee = (financed - residual) / term
// financeFee      = (financed + residual) * moneyFactor
// moneyFactor     = interestRate / 2400
export function monthlyPayment(
  financed: number,
  residual: number,
  interestRate: number,
  term: number,
): number {
  if (term <= 0) return 0;
  const depreciationFee = (financed - residual) / term;
  const financeFee = (financed + residual) * (interestRate / 2400);
  const payment = depreciationFee + financeFee;
  return payment > 0 ? payment : 0;
}

export interface LeaseBreakdown {
  downpayment: number;
  residual: number;
  financed: number;
  monthly: number;
}

export function leaseBreakdown(
  price: number,
  params: LeaseParams,
): LeaseBreakdown {
  const downpayment = price * (params.downpaymentPercent / 100);
  const residual = price * (params.residualPercent / 100);
  const financed = price - downpayment;
  const monthly = monthlyPayment(
    financed,
    residual,
    params.interestRate,
    params.leaseTerm,
  );
  return { downpayment, residual, financed, monthly };
}

export interface Financials {
  optionsPrice: number;
  totalPrice: number;
  downpayment: number;
  monthly: number;
  regTax: number;
  annualTax: number;
  /** MTPL, annual €. */
  mtpl: number;
  /** Kasko, MONTHLY € (average of offers when present). */
  kasko: number;
  /** Kasko annualized (monthly × 12). */
  kaskoAnnual: number;
  /** Combined ANNUAL insurance: mtpl + kaskoAnnual. */
  insurance: number;
  /** Both MTPL and kasko quoted (insuranceFor). */
  insuranceKnown: boolean;
  /** €/mo, lease + (annualTax + insurance) / 12. */
  allIn: number;
  totalOverTerm: number;
}

/** Lease params for one car: its own live rate unless the user set one (#40).
 * Without this every comparison row was priced at the selected car's rate. */
export function paramsForCar(
  car: Car,
  params: LeaseParams,
  rateOverridden: boolean,
): LeaseParams {
  return rateOverridden
    ? params
    : { ...params, interestRate: effectiveInterestRate(car) };
}

/** One car's full monthly picture (#40). Every view (summary, TCO, mobile
 * bar, comparison rows) reads this, so the numbers can't drift apart. */
export interface AllIn {
  optionsPrice: number;
  regTax: number;
  /** Discounted base + options + regTax (financed). */
  totalPrice: number;
  downpayment: number;
  residual: number;
  financed: number;
  /** Rate actually used, percent. */
  interestRate: number;
  /** €/mo, "Liising". */
  lease: number;
  /** €/yr. */
  annualTax: number;
  /** mtpl annual, kasko monthly, known flags. */
  insurance: CarInsurance;
  /** €/mo, "Kokku kuus" = lease + (annualTax + insurance.annual) / 12. */
  allIn: number;
  /** downpayment + lease × term + (annualTax + insurance.annual) × years. */
  totalOverTerm: number;
}

// Reg tax is baked into totalPrice (financed alongside the car), so it is not
// added again to totalOverTerm, which would double-count it. Annual tax and
// insurance are pro-rated per year of the term. An unknown insurance part is
// 0 here; callers use `insurance.known` to flag or exclude it.
export function monthlyAllIn(
  car: Car,
  selectedOptions: CarOption[],
  params: LeaseParams,
  taxConfig: TaxConfig,
): AllIn {
  const optionsPrice = totalOptionsPrice(car, selectedOptions);
  const regTax = computeTaxFor(car, taxConfig.registration);
  const price = totalPrice(car, selectedOptions, taxConfig);
  const { downpayment, residual, financed, monthly } = leaseBreakdown(price, params);
  const annualTax = computeTaxFor(car, taxConfig.annual);
  const insurance = insuranceFor(car);
  const years = params.leaseTerm / 12;
  const recurringAnnual = annualTax + insurance.annual;
  return {
    optionsPrice,
    regTax,
    totalPrice: price,
    downpayment,
    residual,
    financed,
    interestRate: params.interestRate,
    lease: monthly,
    annualTax,
    insurance,
    allIn: monthly + recurringAnnual / 12,
    totalOverTerm: downpayment + monthly * params.leaseTerm + recurringAnnual * years,
  };
}

// Full financial picture for a car at a given preset: a flat mapping of
// monthlyAllIn, kept for its callers and the mainPrices pin.
export function financialsFor(
  car: Car,
  preset: Preset,
  params: LeaseParams,
  taxConfig: TaxConfig,
): Financials {
  const fin = monthlyAllIn(car, optionsForPreset(car, preset), params, taxConfig);
  return {
    optionsPrice: fin.optionsPrice,
    totalPrice: fin.totalPrice,
    downpayment: fin.downpayment,
    monthly: fin.lease,
    regTax: fin.regTax,
    annualTax: fin.annualTax,
    mtpl: fin.insurance.mtplAnnual,
    kasko: fin.insurance.kaskoMonthly,
    kaskoAnnual: fin.insurance.kaskoAnnual,
    insurance: fin.insurance.annual,
    insuranceKnown: fin.insurance.known,
    allIn: fin.allIn,
    totalOverTerm: fin.totalOverTerm,
  };
}
