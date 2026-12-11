/**
 * Pure reducing-balance loan EMI and amortization utilities.
 * All intermediate calculations preserve full IEEE-754 double precision;
 * rounding is left strictly to display formatters.
 */

function assertValidCalculationInputs(principal, annualRate, months) {
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new RangeError('Principal must be a finite positive number.');
  }
  if (!Number.isFinite(annualRate) || annualRate < 0) {
    throw new RangeError('Annual interest rate must be a finite non-negative number.');
  }
  if (!Number.isInteger(months) || months < 1) {
    throw new RangeError('Tenure in months must be an integer >= 1.');
  }
}

/**
 * Converts a whole number of months into its equivalent in years.
 * Rounds only cleanly representable multiples (e.g., 18 -> 1.5),
 * otherwise limits to 4 decimal places for clean display.
 */
export function monthsToYearsValue(months) {
  if (!Number.isFinite(months) || months <= 0) {
    return 0;
  }
  const years = months / 12;
  return Number(years.toFixed(4));
}

/**
 * Converts a year count into a whole number of months when exact.
 */
export function yearsToMonthsValue(years) {
  if (!Number.isFinite(years) || years <= 0) {
    return 0;
  }
  return years * 12;
}

/**
 * Calculates monthly EMI using the reducing-balance formula:
 * EMI = P * R * (1 + R)^N / ((1 + R)^N - 1)
 *     = P * R / (1 - exp(-N * log1p(R)))
 * Uses Math.log1p and Math.expm1 to maintain numerical stability for small rates.
 */
export function calculateMonthlyEmi(principal, annualRate, months) {
  assertValidCalculationInputs(principal, annualRate, months);

  if (annualRate === 0) {
    return principal / months;
  }

  const monthlyRate = annualRate / 12 / 100;
  const x = months * Math.log1p(monthlyRate);
  return (principal * monthlyRate) / -Math.expm1(-x);
}

/**
 * Calculates total repayment over the full loan tenure.
 */
export function calculateTotalRepayment(principal, annualRate, months) {
  assertValidCalculationInputs(principal, annualRate, months);

  if (annualRate === 0) {
    return principal;
  }

  const emi = calculateMonthlyEmi(principal, annualRate, months);
  return emi * months;
}

/**
 * Calculates total interest paid over the full loan tenure.
 * Clamped at 0 to prevent tiny negative floating-point artifacts.
 */
export function calculateTotalInterest(principal, annualRate, months) {
  assertValidCalculationInputs(principal, annualRate, months);

  if (annualRate === 0) {
    return 0;
  }

  const totalRepayment = calculateTotalRepayment(principal, annualRate, months);
  return Math.max(0, totalRepayment - principal);
}

/**
 * Closed-form outstanding balance after `paymentsMade` monthly installments.
 */
export function calculateOutstandingBalance(
  principal,
  annualRate,
  months,
  paymentsMade
) {
  assertValidCalculationInputs(principal, annualRate, months);

  if (!Number.isInteger(paymentsMade) || paymentsMade < 0) {
    throw new RangeError('paymentsMade must be a non-negative integer.');
  }

  if (paymentsMade === 0) {
    return principal;
  }

  if (paymentsMade >= months) {
    return 0;
  }

  if (annualRate === 0) {
    return Math.max(0, principal * (1 - paymentsMade / months));
  }

  const monthlyRate = annualRate / 12 / 100;
  const logRate = Math.log1p(monthlyRate);
  const ratio =
    Math.expm1(-(months - paymentsMade) * logRate) /
    Math.expm1(-months * logRate);

  return Math.max(0, principal * ratio);
}

/**
 * Generates the month-by-month amortization schedule from month 1 to N.
 * Ensures final balance closes cleanly at 0 and non-negative components.
 */
export function generateAmortizationSchedule(principal, annualRate, months) {
  assertValidCalculationInputs(principal, annualRate, months);

  const emi = calculateMonthlyEmi(principal, annualRate, months);
  const monthlyRate = annualRate / 12 / 100;
  const schedule = new Array(months);

  let balance = principal;
  let cumulativePrincipal = 0;
  let cumulativeInterest = 0;

  for (let month = 1; month <= months; month += 1) {
    const openingBalance = balance;
    const interest = annualRate === 0 ? 0 : Math.max(0, openingBalance * monthlyRate);

    let principalPaid;
    let closingBalance;
    let payment;

    if (month === months) {
      // Settle final residual balance cleanly to zero to eliminate float drift
      principalPaid = openingBalance;
      payment = principalPaid + interest;
      closingBalance = 0;
    } else {
      principalPaid = Math.max(0, Math.min(openingBalance, emi - interest));
      payment = principalPaid + interest;
      closingBalance = Math.max(0, openingBalance - principalPaid);
    }

    cumulativePrincipal += principalPaid;
    cumulativeInterest += interest;
    balance = closingBalance;

    schedule[month - 1] = {
      month,
      openingBalance,
      payment,
      principalPaid,
      interestPaid: interest,
      closingBalance,
      cumulativePrincipal,
      cumulativeInterest,
    };
  }

  return schedule;
}

/**
 * Computes complete loan summary metrics, cost split, amortization schedule,
 * and first-year (or full-tenure if < 12 months) milestone insights.
 */
export function calculateLoanBreakdown(principal, annualRate, months) {
  assertValidCalculationInputs(principal, annualRate, months);

  const monthlyEmi = calculateMonthlyEmi(principal, annualRate, months);
  const totalRepayment = calculateTotalRepayment(principal, annualRate, months);
  const totalInterest = calculateTotalInterest(principal, annualRate, months);
  const schedule = generateAmortizationSchedule(principal, annualRate, months);

  const principalSharePercent =
    totalRepayment > 0 ? (principal / totalRepayment) * 100 : 100;
  const interestSharePercent = Math.max(0, 100 - principalSharePercent);

  const milestoneMonths = Math.min(12, months);
  const milestoneEntry = schedule[milestoneMonths - 1];
  const milestonePrincipalRepaid = milestoneEntry.cumulativePrincipal;
  const milestoneRemainingBalance = milestoneEntry.closingBalance;
  const milestonePrincipalPercent = Math.min(
    100,
    Math.max(0, (milestonePrincipalRepaid / principal) * 100)
  );

  return {
    principal,
    annualRate,
    months,
    monthlyEmi,
    totalInterest,
    totalRepayment,
    principalSharePercent,
    interestSharePercent,
    schedule,
    milestone: {
      months: milestoneMonths,
      isFullTenure: months <= 12,
      principalRepaid: milestonePrincipalRepaid,
      interestPaid: milestoneEntry.cumulativeInterest,
      remainingBalance: milestoneRemainingBalance,
      principalRepaidPercent: milestonePrincipalPercent,
    },
  };
}
