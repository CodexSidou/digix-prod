export type MinorUnits = number;

export interface Money {
  minor: MinorUnits;
  currency: 'EUR' | 'USD' | 'DZD';
}

export function addMoney(a: MinorUnits, b: MinorUnits): MinorUnits {
  return a + b;
}

export function subMoney(a: MinorUnits, b: MinorUnits): MinorUnits {
  return a - b;
}

export function mulMoney(minor: MinorUnits, qty: number): MinorUnits {
  if (!Number.isInteger(qty) || qty < 0) throw new Error('qty must be a non-negative integer');
  return minor * qty;
}

export function percentOf(minor: MinorUnits, basisPoints: number): MinorUnits {
  return Math.round((minor * basisPoints) / 10000);
}

export interface ProfitInput {
  retailMinor: number;
  supplierCostMinor: number;
  paymentFeeBps: number;
  paymentFeeFixedMinor: number;
  fxFeeBps: number;
  refundReserveBps: number;
  otherCostMinor: number;
}

export interface ProfitResult {
  retailMinor: number;
  supplierCostMinor: number;
  paymentFeeMinor: number;
  fxFeeMinor: number;
  refundReserveMinor: number;
  otherCostMinor: number;
  totalCostMinor: number;
  contributionMinor: number;
  marginBps: number;
}

export function calculateContribution(input: ProfitInput): ProfitResult {
  const paymentFeeMinor = percentOf(input.retailMinor, input.paymentFeeBps) + input.paymentFeeFixedMinor;
  const fxFeeMinor = percentOf(input.retailMinor, input.fxFeeBps);
  const refundReserveMinor = percentOf(input.retailMinor, input.refundReserveBps);
  const totalCostMinor =
    input.supplierCostMinor + paymentFeeMinor + fxFeeMinor + refundReserveMinor + input.otherCostMinor;
  const contributionMinor = subMoney(input.retailMinor, totalCostMinor);
  const marginBps = input.retailMinor > 0 ? Math.round((contributionMinor * 10000) / input.retailMinor) : 0;
  return {
    retailMinor: input.retailMinor,
    supplierCostMinor: input.supplierCostMinor,
    paymentFeeMinor,
    fxFeeMinor,
    refundReserveMinor,
    otherCostMinor: input.otherCostMinor,
    totalCostMinor,
    contributionMinor,
    marginBps
  };
}

export function isMarginAcceptable(
  contributionMinor: number,
  retailMinor: number,
  minMarginPercent: number
): boolean {
  if (retailMinor <= 0) return false;
  const minBps = Math.round(minMarginPercent * 100);
  const marginBps = Math.round((contributionMinor * 10000) / retailMinor);
  return marginBps >= minBps;
}
