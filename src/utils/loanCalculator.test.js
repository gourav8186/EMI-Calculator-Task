import { describe, expect, it } from 'vitest';
import {
  calculateLoanBreakdown,
  calculateMonthlyEmi,
  calculateOutstandingBalance,
  calculateTotalInterest,
  calculateTotalRepayment,
  generateAmortizationSchedule,
  monthsToYearsValue,
  yearsToMonthsValue,
} from './loanCalculator.js';
import {
  validateAnnualRate,
  validateLoanAmount,
  validateLoanInputs,
  validateTenure,
} from './validation.js';
import {
  formatDurationLabel,
  formatINR,
  formatINRCompact,
  formatPercent,
} from './formatters.js';

describe('loanCalculator core EMI and amortization math', () => {
  it('computes standard EMI, total interest, and total repayment for default values (₹5,00,000, 8.5%, 5 years)', () => {
    const principal = 500000;
    const annualRate = 8.5;
    const months = 60;

    // Independently verified with 50-digit Decimal arithmetic:
    // EMI = 10258.2656635256247...
    // Total Repayment = 615495.93981153748...
    // Total Interest = 115495.93981153748...
    const emi = calculateMonthlyEmi(principal, annualRate, months);
    const totalRepayment = calculateTotalRepayment(principal, annualRate, months);
    const totalInterest = calculateTotalInterest(principal, annualRate, months);

    expect(emi).toBeCloseTo(10258.2656635, 6);
    expect(totalRepayment).toBeCloseTo(615495.9398115, 5);
    expect(totalInterest).toBeCloseTo(115495.9398115, 5);
    expect(totalRepayment - principal).toBeCloseTo(totalInterest, 8);
    expect(emi * months).toBeCloseTo(totalRepayment, 8);
  });

  it('handles zero-interest loans without division by zero or negative interest', () => {
    const principal = 300000;
    const months = 24;

    const emi = calculateMonthlyEmi(principal, 0, months);
    const totalRepayment = calculateTotalRepayment(principal, 0, months);
    const totalInterest = calculateTotalInterest(principal, 0, months);
    const breakdown = calculateLoanBreakdown(principal, 0, months);

    expect(emi).toBe(12500);
    expect(totalRepayment).toBe(300000);
    expect(totalInterest).toBe(0);
    expect(breakdown.interestSharePercent).toBe(0);
    expect(breakdown.principalSharePercent).toBe(100);
  });

  it('computes one-month loans accurately (principal + 1 month interest)', () => {
    const principal = 100000;
    const annualRate = 12; // 1% per month
    const months = 1;

    const emi = calculateMonthlyEmi(principal, annualRate, months);
    const totalRepayment = calculateTotalRepayment(principal, annualRate, months);
    const totalInterest = calculateTotalInterest(principal, annualRate, months);
    const breakdown = calculateLoanBreakdown(principal, annualRate, months);

    expect(emi).toBeCloseTo(101000, 6);
    expect(totalRepayment).toBeCloseTo(101000, 6);
    expect(totalInterest).toBeCloseTo(1000, 6);
    expect(breakdown.milestone.isFullTenure).toBe(true);
    expect(breakdown.milestone.months).toBe(1);
    expect(breakdown.milestone.remainingBalance).toBe(0);
    expect(breakdown.milestone.principalRepaidPercent).toBeCloseTo(100, 6);
  });

  it('supports maximum supported tenure (600 months / 50 years) cleanly', () => {
    const principal = 10000000;
    const annualRate = 9.25;
    const months = 600;

    const emi = calculateMonthlyEmi(principal, annualRate, months);
    const schedule = generateAmortizationSchedule(principal, annualRate, months);

    expect(Number.isFinite(emi)).toBe(true);
    expect(emi).toBeCloseTo(77860.306646, 5);
    expect(schedule).toHaveLength(600);
    expect(schedule[599].closingBalance).toBe(0);

    const totalPrincipalPaid = schedule.reduce(
      (sum, row) => sum + row.principalPaid,
      0
    );
    expect(totalPrincipalPaid).toBeCloseTo(principal, 4);
  });

  it('handles decimal interest rates accurately (including very small rates)', () => {
    const emi = calculateMonthlyEmi(250000, 7.35, 36);
    expect(emi).toBeCloseTo(7759.343495, 5);

    // Very small interest rate tests numerical stability of log1p/expm1
    const tinyRateEmi = calculateMonthlyEmi(100000, 0.01, 12);
    expect(tinyRateEmi).toBeCloseTo(8333.784729, 5);
    expect(calculateTotalInterest(100000, 0.01, 12)).toBeGreaterThan(0);
  });

  it('reaches exact zero outstanding balance after the final payment and sums principal across schedule', () => {
    const principal = 750000;
    const annualRate = 10.75;
    const months = 48;

    const schedule = generateAmortizationSchedule(principal, annualRate, months);
    const lastRow = schedule[schedule.length - 1];

    expect(lastRow.closingBalance).toBe(0);
    expect(calculateOutstandingBalance(principal, annualRate, months, months)).toBe(0);
    expect(calculateOutstandingBalance(principal, annualRate, months, 0)).toBe(principal);

    // Closed-form outstanding balance at month 12 matches iterative schedule
    expect(
      calculateOutstandingBalance(principal, annualRate, months, 12)
    ).toBeCloseTo(schedule[11].closingBalance, 5);

    const totalPrincipalPaid = schedule.reduce(
      (sum, row) => sum + row.principalPaid,
      0
    );
    const totalInterestPaid = schedule.reduce(
      (sum, row) => sum + row.interestPaid,
      0
    );
    const expectedTotalInterest = calculateTotalInterest(
      principal,
      annualRate,
      months
    );

    expect(totalPrincipalPaid).toBeCloseTo(principal, 5);
    expect(totalInterestPaid).toBeCloseTo(expectedTotalInterest, 4);
  });

  it('maintains consistency between EMI, total interest, and total repayment across rates', () => {
    const cases = [
      [1, 0, 1],
      [500000, 8.5, 60],
      [1250000, 11.4, 84],
      [10000000, 18.75, 240],
    ];

    for (const [principal, rate, months] of cases) {
      const breakdown = calculateLoanBreakdown(principal, rate, months);
      expect(breakdown.totalRepayment).toBeCloseTo(
        breakdown.principal + breakdown.totalInterest,
        6
      );
      expect(breakdown.monthlyEmi * months).toBeCloseTo(
        breakdown.totalRepayment,
        6
      );
      expect(
        breakdown.principalSharePercent + breakdown.interestSharePercent
      ).toBeCloseTo(100, 8);
    }
  });

  it('computes first-12-payment milestone and shorter-tenure milestone accurately', () => {
    const fiveYear = calculateLoanBreakdown(500000, 8.5, 60);
    expect(fiveYear.milestone.months).toBe(12);
    expect(fiveYear.milestone.isFullTenure).toBe(false);
    expect(
      fiveYear.milestone.principalRepaid + fiveYear.milestone.remainingBalance
    ).toBeCloseTo(500000, 6);
    expect(fiveYear.milestone.principalRepaidPercent).toBeCloseTo(
      (fiveYear.milestone.principalRepaid / 500000) * 100,
      6
    );

    const sixMonth = calculateLoanBreakdown(120000, 10, 6);
    expect(sixMonth.milestone.months).toBe(6);
    expect(sixMonth.milestone.isFullTenure).toBe(true);
    expect(sixMonth.milestone.principalRepaid).toBeCloseTo(120000, 6);
    expect(sixMonth.milestone.remainingBalance).toBe(0);
    expect(sixMonth.milestone.principalRepaidPercent).toBeCloseTo(100, 6);
  });

  it('converts between years and months consistently', () => {
    expect(yearsToMonthsValue(5)).toBe(60);
    expect(yearsToMonthsValue(1.5)).toBe(18);
    expect(monthsToYearsValue(60)).toBe(5);
    expect(monthsToYearsValue(18)).toBe(1.5);
  });
});

describe('input validation utilities', () => {
  it('rejects invalid loan amounts (empty, zero, negative, NaN, Infinity, over max)', () => {
    expect(validateLoanAmount('').valid).toBe(false);
    expect(validateLoanAmount('   ').valid).toBe(false);
    expect(validateLoanAmount('0').valid).toBe(false);
    expect(validateLoanAmount('-50000').valid).toBe(false);
    expect(validateLoanAmount('abc').valid).toBe(false);
    expect(validateLoanAmount(NaN).valid).toBe(false);
    expect(validateLoanAmount(Infinity).valid).toBe(false);
    expect(validateLoanAmount('10000001').valid).toBe(false);

    expect(validateLoanAmount('1').valid).toBe(true);
    expect(validateLoanAmount('5,00,000').value).toBe(500000);
    expect(validateLoanAmount('10000000').valid).toBe(true);
  });

  it('rejects invalid interest rates (negative, empty, non-numeric, over 100%)', () => {
    expect(validateAnnualRate('').valid).toBe(false);
    expect(validateAnnualRate('-0.5').valid).toBe(false);
    expect(validateAnnualRate('100.01').valid).toBe(false);
    expect(validateAnnualRate('rate').valid).toBe(false);
    expect(validateAnnualRate(NaN).valid).toBe(false);
    expect(validateAnnualRate(Infinity).valid).toBe(false);

    expect(validateAnnualRate('0').valid).toBe(true);
    expect(validateAnnualRate('8.55').value).toBe(8.55);
    expect(validateAnnualRate('100').valid).toBe(true);
  });

  it('rejects invalid tenures (empty, zero, negative, fractional months, over 600 months)', () => {
    expect(validateTenure('', 'years').valid).toBe(false);
    expect(validateTenure('0', 'years').valid).toBe(false);
    expect(validateTenure('0', 'months').valid).toBe(false);
    expect(validateTenure('-2', 'years').valid).toBe(false);
    expect(validateTenure('12.5', 'months').valid).toBe(false);
    expect(validateTenure('1.3', 'years').valid).toBe(false);
    expect(validateTenure('601', 'months').valid).toBe(false);
    expect(validateTenure('51', 'years').valid).toBe(false);

    expect(validateTenure('1', 'months').months).toBe(1);
    expect(validateTenure('1.5', 'years').months).toBe(18);
    expect(validateTenure('50', 'years').months).toBe(600);
  });

  it('returns null normalized values when any field is invalid', () => {
    const invalidResult = validateLoanInputs({
      amount: '500000',
      annualRate: '-1',
      tenureValue: '5',
      tenureUnit: 'years',
    });

    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.values).toBeNull();
    expect(invalidResult.errors.annualRate).not.toBe('');
    expect(invalidResult.errors.amount).toBe('');
  });
});

describe('currency and duration formatting (en-IN)', () => {
  it('formats Indian currency, compact labels, percentages, and duration strings', () => {
    expect(formatINR(500000, { decimals: 0 })).toBe('₹5,00,000');
    expect(formatINR(10258.27)).toBe('₹10,258.27');
    expect(formatINR(-0)).toBe('₹0.00');
    expect(formatINRCompact(500000)).toBe('₹5L');
    expect(formatINRCompact(10000000)).toBe('₹1Cr');
    expect(formatINRCompact(25000)).toBe('₹25K');
    expect(formatINRCompact(0)).toBe('₹0');
    expect(formatPercent(81.234)).toBe('81.2%');
    expect(formatDurationLabel(1)).toBe('1 month');
    expect(formatDurationLabel(18)).toBe('1 year 6 months');
    expect(formatDurationLabel(60)).toBe('5 years');
  });
});
