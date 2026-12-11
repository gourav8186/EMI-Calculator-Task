export const LOAN_LIMITS = {
  amount: {
    min: 1,
    max: 10000000,
    sliderMin: 5000,
    sliderMax: 10000000,
    sliderStep: 5000,
    defaultValue: 500000,
  },
  annualRate: {
    min: 0,
    max: 100,
    sliderMin: 0,
    sliderMax: 30,
    sliderStep: 0.1,
    defaultValue: 8.5,
  },
  tenureMonths: {
    min: 1,
    max: 600,
    defaultValue: 60,
  },
  tenureYears: {
    min: 1,
    max: 50,
    sliderMin: 1,
    sliderMax: 30,
    sliderStep: 1,
    defaultValue: 5,
  },
};

export const DEFAULT_LOAN_INPUTS = {
  amount: String(LOAN_LIMITS.amount.defaultValue),
  annualRate: String(LOAN_LIMITS.annualRate.defaultValue),
  tenureValue: String(LOAN_LIMITS.tenureYears.defaultValue),
  tenureUnit: 'years',
};

/**
 * Parses a raw user input string into a finite number, or returns null when empty/invalid.
 * Strips commas so Indian-formatted numbers like "5,00,000" can also be pasted cleanly.
 */
export function parseNumericInput(rawValue) {
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue) ? rawValue : null;
  }

  if (typeof rawValue !== 'string') {
    return null;
  }

  const trimmed = rawValue.replace(/,/g, '').trim();
  if (trimmed === '') {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Validates the loan principal input.
 */
export function validateLoanAmount(rawValue) {
  if (typeof rawValue === 'string' && rawValue.trim() === '') {
    return { valid: false, value: null, error: 'Enter a loan amount.' };
  }

  const parsed = parseNumericInput(rawValue);
  if (parsed === null) {
    return {
      valid: false,
      value: null,
      error: 'Loan amount must be a valid number.',
    };
  }

  if (parsed < LOAN_LIMITS.amount.min) {
    return {
      valid: false,
      value: null,
      error: 'Loan amount must be at least ₹1.',
    };
  }

  if (parsed > LOAN_LIMITS.amount.max) {
    return {
      valid: false,
      value: null,
      error: 'Loan amount cannot exceed ₹1,00,00,000.',
    };
  }

  return { valid: true, value: parsed, error: '' };
}

/**
 * Validates the annual interest rate input (percentage).
 */
export function validateAnnualRate(rawValue) {
  if (typeof rawValue === 'string' && rawValue.trim() === '') {
    return { valid: false, value: null, error: 'Enter an interest rate.' };
  }

  const parsed = parseNumericInput(rawValue);
  if (parsed === null) {
    return {
      valid: false,
      value: null,
      error: 'Interest rate must be a valid number.',
    };
  }

  if (parsed < LOAN_LIMITS.annualRate.min) {
    return {
      valid: false,
      value: null,
      error: 'Interest rate cannot be negative.',
    };
  }

  if (parsed > LOAN_LIMITS.annualRate.max) {
    return {
      valid: false,
      value: null,
      error: 'Interest rate cannot exceed 100%.',
    };
  }

  return { valid: true, value: parsed, error: '' };
}

/**
 * Validates loan tenure in the selected unit ("years" or "months")
 * and normalizes it to a whole number of months between 1 and 600.
 */
export function validateTenure(rawValue, unit = 'years') {
  if (unit !== 'years' && unit !== 'months') {
    return {
      valid: false,
      months: null,
      error: 'Select either years or months for tenure.',
    };
  }

  if (typeof rawValue === 'string' && rawValue.trim() === '') {
    return { valid: false, months: null, error: 'Enter a loan tenure.' };
  }

  const parsed = parseNumericInput(rawValue);
  if (parsed === null) {
    return {
      valid: false,
      months: null,
      error: 'Loan tenure must be a valid number.',
    };
  }

  if (parsed <= 0) {
    return {
      valid: false,
      months: null,
      error: 'Loan tenure must be at least 1 month.',
    };
  }

  const rawMonths = unit === 'years' ? parsed * 12 : parsed;
  const roundedMonths = Math.round(rawMonths);

  // Guard against floating-point noise on exact multiples (e.g., 0.1 * 12 = 1.2 vs 1.5 * 12 = 18)
  if (Math.abs(rawMonths - roundedMonths) > 1e-6) {
    return {
      valid: false,
      months: null,
      error:
        unit === 'years'
          ? 'Tenure in years must equal a whole number of months (for example, 1, 1.5, or 5).'
          : 'Loan tenure in months must be a whole number.',
    };
  }

  if (roundedMonths < LOAN_LIMITS.tenureMonths.min) {
    return {
      valid: false,
      months: null,
      error: 'Loan tenure must be at least 1 month.',
    };
  }

  if (roundedMonths > LOAN_LIMITS.tenureMonths.max) {
    return {
      valid: false,
      months: null,
      error: 'Loan tenure cannot exceed 600 months (50 years).',
    };
  }

  return { valid: true, months: roundedMonths, error: '' };
}

/**
 * Validates all three loan inputs together and returns normalized values when valid.
 */
export function validateLoanInputs({ amount, annualRate, tenureValue, tenureUnit }) {
  const amountResult = validateLoanAmount(amount);
  const rateResult = validateAnnualRate(annualRate);
  const tenureResult = validateTenure(tenureValue, tenureUnit);

  const isValid = amountResult.valid && rateResult.valid && tenureResult.valid;

  return {
    isValid,
    errors: {
      amount: amountResult.error,
      annualRate: rateResult.error,
      tenure: tenureResult.error,
    },
    values: isValid
      ? {
          principal: amountResult.value,
          annualRate: rateResult.value,
          months: tenureResult.months,
        }
      : null,
  };
}
