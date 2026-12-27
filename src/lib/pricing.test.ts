import { describe, expect, it } from 'vitest';
import { calculateContribution, isMarginAcceptable, percentOf } from './pricing';

describe('pricing', () => {
  it('calculates contribution with integer minor units', () => {
    const r = calculateContribution({
      retailMinor: 2299,
      supplierCostMinor: 1880,
      paymentFeeBps: 250,
      paymentFeeFixedMinor: 25,
      fxFeeBps: 0,
      refundReserveBps: 200,
      otherCostMinor: 0
    });
    expect(r.paymentFeeMinor).toBe(82);
    expect(r.refundReserveMinor).toBe(46);
    expect(r.totalCostMinor).toBe(1880 + 82 + 0 + 46 + 0);
    expect(r.contributionMinor).toBe(2299 - r.totalCostMinor);
    expect(Number.isInteger(r.contributionMinor)).toBe(true);
  });

  it('percentOf rounds deterministically', () => {
    expect(percentOf(1000, 250)).toBe(25);
    expect(percentOf(3333, 250)).toBe(83);
  });

  it('rejects negative/insufficient margin', () => {
    const r = calculateContribution({
      retailMinor: 1000,
      supplierCostMinor: 950,
      paymentFeeBps: 250,
      paymentFeeFixedMinor: 25,
      fxFeeBps: 100,
      refundReserveBps: 200,
      otherCostMinor: 0
    });
    expect(r.contributionMinor).toBeLessThan(0);
    expect(isMarginAcceptable(r.contributionMinor, r.retailMinor, 8)).toBe(false);
  });

  it('accepts healthy margin', () => {
    const r = calculateContribution({
      retailMinor: 5999,
      supplierCostMinor: 4400,
      paymentFeeBps: 250,
      paymentFeeFixedMinor: 25,
      fxFeeBps: 0,
      refundReserveBps: 200,
      otherCostMinor: 0
    });
    expect(r.contributionMinor).toBeGreaterThan(0);
    expect(isMarginAcceptable(r.contributionMinor, r.retailMinor, 8)).toBe(true);
  });
});
