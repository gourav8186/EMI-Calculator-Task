import { useCallback, useMemo, useState } from 'react';
import { calculateLoanBreakdown } from '../utils/loanCalculator.js';
import {
  DEFAULT_LOAN_INPUTS,
  LOAN_LIMITS,
  validateLoanInputs,
} from '../utils/validation.js';

const INITIAL_STATE = {
  ...DEFAULT_LOAN_INPUTS,
  preservedMonths: null,
};

function formatYearsFromMonths(months) {
  const exact = months / 12;
  if ((months * 100) % 12 === 0) {
    return String(exact);
  }
  return String(Number(exact.toFixed(2)));
}

/**
 * Manages loan calculator inputs, unit switching, validation, and real-time EMI outputs.
 */
export function useLoanCalculator() {
  const [state, setState] = useState(INITIAL_STATE);

  const validation = useMemo(() => {
    if (state.preservedMonths !== null && state.tenureUnit === 'years') {
      return validateLoanInputs({
        amount: state.amount,
        annualRate: state.annualRate,
        tenureValue: String(state.preservedMonths),
        tenureUnit: 'months',
      });
    }
    return validateLoanInputs(state);
  }, [state]);

  const breakdown = useMemo(() => {
    if (!validation.isValid || !validation.values) {
      return null;
    }
    const { principal, annualRate, months } = validation.values;
    return calculateLoanBreakdown(principal, annualRate, months);
  }, [validation]);

  const setAmount = useCallback((value) => {
    setState((prev) => ({ ...prev, amount: String(value) }));
  }, []);

  const setAnnualRate = useCallback((value) => {
    setState((prev) => ({ ...prev, annualRate: String(value) }));
  }, []);

  const setTenureValue = useCallback((value) => {
    setState((prev) => ({
      ...prev,
      tenureValue: String(value),
      preservedMonths: null,
    }));
  }, []);

  const setTenureUnit = useCallback((nextUnit) => {
    if (nextUnit !== 'years' && nextUnit !== 'months') {
      return;
    }

    setState((prev) => {
      if (prev.tenureUnit === nextUnit) {
        return prev;
      }

      const currentValidation =
        prev.preservedMonths !== null && prev.tenureUnit === 'years'
          ? validateLoanInputs({
              amount: prev.amount,
              annualRate: prev.annualRate,
              tenureValue: String(prev.preservedMonths),
              tenureUnit: 'months',
            })
          : validateLoanInputs(prev);

      const activeMonths =
        prev.preservedMonths !== null
          ? prev.preservedMonths
          : currentValidation.values?.months ?? null;

      if (activeMonths === null) {
        return {
          ...prev,
          tenureUnit: nextUnit,
          preservedMonths: null,
        };
      }

      if (nextUnit === 'months') {
        return {
          ...prev,
          tenureUnit: 'months',
          tenureValue: String(activeMonths),
          preservedMonths: null,
        };
      }

      const isCleanDecimalYear = (activeMonths * 100) % 12 === 0;
      return {
        ...prev,
        tenureUnit: 'years',
        tenureValue: formatYearsFromMonths(activeMonths),
        preservedMonths: isCleanDecimalYear ? null : activeMonths,
      };
    });
  }, []);

  const resetCalculator = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  const isDefaultState =
    state.amount === DEFAULT_LOAN_INPUTS.amount &&
    state.annualRate === DEFAULT_LOAN_INPUTS.annualRate &&
    state.tenureValue === DEFAULT_LOAN_INPUTS.tenureValue &&
    state.tenureUnit === DEFAULT_LOAN_INPUTS.tenureUnit;

  // Clamped slider values stay responsive even when manual input is cleared or beyond slider limits
  const sliderValues = useMemo(() => {
    const rawAmount = Number(String(state.amount).replace(/,/g, ''));
    const amount = Number.isFinite(rawAmount)
      ? Math.min(
          LOAN_LIMITS.amount.sliderMax,
          Math.max(LOAN_LIMITS.amount.sliderMin, rawAmount)
        )
      : LOAN_LIMITS.amount.defaultValue;

    const rawRate = Number(String(state.annualRate).replace(/,/g, ''));
    const annualRate = Number.isFinite(rawRate)
      ? Math.min(
          LOAN_LIMITS.annualRate.sliderMax,
          Math.max(LOAN_LIMITS.annualRate.sliderMin, rawRate)
        )
      : LOAN_LIMITS.annualRate.defaultValue;

    const rawTenure =
      state.preservedMonths !== null && state.tenureUnit === 'years'
        ? state.preservedMonths / 12
        : Number(String(state.tenureValue).replace(/,/g, ''));

    const tenureMin =
      state.tenureUnit === 'years'
        ? LOAN_LIMITS.tenureYears.min
        : LOAN_LIMITS.tenureMonths.min;
    const tenureMax =
      state.tenureUnit === 'years'
        ? LOAN_LIMITS.tenureYears.max
        : LOAN_LIMITS.tenureMonths.max;

    const tenure = Number.isFinite(rawTenure)
      ? Math.min(tenureMax, Math.max(tenureMin, Math.round(rawTenure)))
      : state.tenureUnit === 'years'
        ? LOAN_LIMITS.tenureYears.defaultValue
        : LOAN_LIMITS.tenureMonths.defaultValue;

    return { amount, annualRate, tenure };
  }, [state]);

  return {
    inputs: {
      amount: state.amount,
      annualRate: state.annualRate,
      tenureValue: state.tenureValue,
      tenureUnit: state.tenureUnit,
    },
    sliderValues,
    errors: validation.errors,
    isValid: validation.isValid,
    isDefaultState,
    breakdown,
    setAmount,
    setAnnualRate,
    setTenureValue,
    setTenureUnit,
    resetCalculator,
  };
}
