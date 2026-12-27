import type { Car, CarOption, LeaseParams, Preset, TaxConfig } from "./types.ts";
import { computeTaxFor } from "./tax.ts";
import { optionsPriceFor, totalOptionsPrice } from "./options.ts";
import { insuranceFor } from "./insurance.ts";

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
  totalOverTerm: number;
}

// Full financial picture for a car at a given preset (comparison table).
// Reg tax is baked into `price` (financed alongside the car), so it's not
// added separately to totalOverTerm — otherwise it'd double-count. MTPL +
// kasko are user-supplied annual costs; either defaults to 0.
export function financialsFor(
  car: Car,
  preset: Preset,
  params: LeaseParams,
  taxConfig: TaxConfig,
): Financials {
  const optionsPrice = optionsPriceFor(car, preset);
  const regTax = computeTaxFor(car, taxConfig.registration);
  const price = discountedBase(car) + optionsPrice + regTax;
  const { downpayment, monthly } = leaseBreakdown(price, params);
  const annualTax = computeTaxFor(car, taxConfig.annual);
  const ins = insuranceFor(car);
  const years = params.leaseTerm / 12;
  const totalOverTerm =
    downpayment + monthly * params.leaseTerm + (annualTax + ins.annual) * years;
  return {
    optionsPrice,
    totalPrice: price,
    downpayment,
    monthly,
    regTax,
    annualTax,
    mtpl: ins.mtplAnnual,
    kasko: ins.kaskoMonthly,
    kaskoAnnual: ins.kaskoAnnual,
    insurance: ins.annual,
    totalOverTerm,
  };
}
