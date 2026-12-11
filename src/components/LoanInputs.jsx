import { AlertCircle } from 'lucide-react';
import { formatDurationLabel, formatINR } from '../utils/formatters.js';
import { LOAN_LIMITS } from '../utils/validation.js';

function getSliderProgress(value, min, max) {
  if (max <= min) {
    return '0%';
  }
  const pct = ((value - min) / (max - min)) * 100;
  return `${Math.min(100, Math.max(0, pct))}%`;
}

/**
 * Left-column interactive loan parameter controls with synchronized sliders and inline validation.
 */
function LoanInputs({
  inputs,
  sliderValues,
  errors,
  months,
  onAmountChange,
  onRateChange,
  onTenureValueChange,
  onTenureUnitChange,
}) {
  const isYears = inputs.tenureUnit === 'years';
  const tenureMin = isYears
    ? LOAN_LIMITS.tenureYears.min
    : LOAN_LIMITS.tenureMonths.min;
  const tenureMax = isYears
    ? LOAN_LIMITS.tenureYears.max
    : LOAN_LIMITS.tenureMonths.max;

  const amountHasError = Boolean(errors.amount);
  const rateHasError = Boolean(errors.annualRate);
  const tenureHasError = Boolean(errors.tenure);

  const parsedAmount = Number(String(inputs.amount).replace(/,/g, ''));
  const formattedAmountHelper =
    !amountHasError && Number.isFinite(parsedAmount) && parsedAmount >= 1
      ? formatINR(parsedAmount, { decimals: parsedAmount % 1 === 0 ? 0 : 2 })
      : null;

  return (
    <section className="card" aria-labelledby="your-loan-heading">
      <h2 id="your-loan-heading" className="section-title">
        Your Loan
      </h2>
      <p className="section-subtitle">
        Adjust the loan parameters to see your commitment update instantly.
      </p>

      <form
        className="loan-form"
        onSubmit={(event) => event.preventDefault()}
        noValidate
      >
        {/* Loan Amount */}
        <div className="field-group">
          <div className="field-header">
            <label htmlFor="loan-amount" className="field-label">
              Loan amount
            </label>
            {formattedAmountHelper && (
              <span className="field-helper-inline tabular-nums">
                {formattedAmountHelper}
              </span>
            )}
          </div>

          <div
            className={`input-control${amountHasError ? ' input-control--error' : ''}`}
          >
            <span className="input-affix input-affix--prefix" aria-hidden="true">
              ₹
            </span>
            <input
              id="loan-amount"
              name="loanAmount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              className="text-input"
              value={inputs.amount}
              onChange={(event) => onAmountChange(event.target.value)}
              aria-invalid={amountHasError}
              aria-describedby={
                amountHasError ? 'loan-amount-error loan-amount-range' : 'loan-amount-range'
              }
              required
            />
          </div>

          <div className="slider-wrapper">
            <input
              id="loan-amount-slider"
              type="range"
              className="range-slider"
              min={LOAN_LIMITS.amount.sliderMin}
              max={LOAN_LIMITS.amount.sliderMax}
              step={LOAN_LIMITS.amount.sliderStep}
              value={sliderValues.amount}
              onChange={(event) => onAmountChange(event.target.value)}
              aria-label="Loan amount slider"
              aria-valuetext={formatINR(sliderValues.amount, { decimals: 0 })}
              style={{
                '--slider-progress': getSliderProgress(
                  sliderValues.amount,
                  LOAN_LIMITS.amount.sliderMin,
                  LOAN_LIMITS.amount.sliderMax
                ),
              }}
            />
            <div id="loan-amount-range" className="range-labels">
              <span>₹5,000 (manual from ₹1)</span>
              <span>₹1,00,00,000</span>
            </div>
          </div>

          {amountHasError && (
            <p id="loan-amount-error" className="field-error" role="alert">
              <AlertCircle size={15} className="field-error__icon" aria-hidden="true" />
              <span>{errors.amount}</span>
            </p>
          )}
        </div>

        {/* Annual Interest Rate */}
        <div className="field-group">
          <div className="field-header">
            <label htmlFor="interest-rate" className="field-label">
              Annual interest rate
            </label>
            <span className="field-helper-inline">Per annum</span>
          </div>

          <div
            className={`input-control${rateHasError ? ' input-control--error' : ''}`}
          >
            <input
              id="interest-rate"
              name="annualRate"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              className="text-input"
              value={inputs.annualRate}
              onChange={(event) => onRateChange(event.target.value)}
              aria-invalid={rateHasError}
              aria-describedby={
                rateHasError ? 'interest-rate-error interest-rate-range' : 'interest-rate-range'
              }
              required
            />
            <span className="input-affix input-affix--suffix" aria-hidden="true">
              %
            </span>
          </div>

          <div className="slider-wrapper">
            <input
              id="interest-rate-slider"
              type="range"
              className="range-slider"
              min={LOAN_LIMITS.annualRate.sliderMin}
              max={LOAN_LIMITS.annualRate.sliderMax}
              step={LOAN_LIMITS.annualRate.sliderStep}
              value={sliderValues.annualRate}
              onChange={(event) => onRateChange(event.target.value)}
              aria-label="Annual interest rate slider"
              aria-valuetext={`${sliderValues.annualRate}% per annum`}
              style={{
                '--slider-progress': getSliderProgress(
                  sliderValues.annualRate,
                  LOAN_LIMITS.annualRate.sliderMin,
                  LOAN_LIMITS.annualRate.sliderMax
                ),
              }}
            />
            <div id="interest-rate-range" className="range-labels">
              <span>0%</span>
              <span>30% slider (manual up to 100%)</span>
            </div>
          </div>

          {rateHasError && (
            <p id="interest-rate-error" className="field-error" role="alert">
              <AlertCircle size={15} className="field-error__icon" aria-hidden="true" />
              <span>{errors.annualRate}</span>
            </p>
          )}
        </div>

        {/* Loan Tenure */}
        <div className="field-group">
          <div className="field-header">
            <label htmlFor="loan-tenure" className="field-label">
              Loan tenure
            </label>

            <div
              className="segmented-toggle"
              role="group"
              aria-label="Loan tenure unit"
            >
              <button
                type="button"
                className="segmented-toggle__btn"
                aria-pressed={isYears}
                onClick={() => onTenureUnitChange('years')}
              >
                Years
              </button>
              <button
                type="button"
                className="segmented-toggle__btn"
                aria-pressed={!isYears}
                onClick={() => onTenureUnitChange('months')}
              >
                Months
              </button>
            </div>
          </div>

          <div
            className={`input-control${tenureHasError ? ' input-control--error' : ''}`}
          >
            <input
              id="loan-tenure"
              name="loanTenure"
              type="text"
              inputMode={isYears ? 'decimal' : 'numeric'}
              autoComplete="off"
              className="text-input"
              value={inputs.tenureValue}
              onChange={(event) => onTenureValueChange(event.target.value)}
              aria-invalid={tenureHasError}
              aria-describedby={
                tenureHasError ? 'loan-tenure-error loan-tenure-range' : 'loan-tenure-range'
              }
              required
            />
            <span className="input-affix input-affix--suffix" aria-hidden="true">
              {isYears ? 'yrs' : 'mos'}
            </span>
          </div>

          <div className="slider-wrapper">
            <input
              id="loan-tenure-slider"
              type="range"
              className="range-slider"
              min={tenureMin}
              max={tenureMax}
              step={1}
              value={sliderValues.tenure}
              onChange={(event) => onTenureValueChange(event.target.value)}
              aria-label={`Loan tenure slider in ${inputs.tenureUnit}`}
              aria-valuetext={`${sliderValues.tenure} ${inputs.tenureUnit}`}
              style={{
                '--slider-progress': getSliderProgress(
                  sliderValues.tenure,
                  tenureMin,
                  tenureMax
                ),
              }}
            />
            <div id="loan-tenure-range" className="range-labels">
              <span>{isYears ? '1 year (min 1 month)' : '1 month'}</span>
              <span>
                {!tenureHasError && months
                  ? `${formatDurationLabel(months)} (${months} ${months === 1 ? 'payment' : 'payments'})`
                  : isYears
                    ? '50 years'
                    : '600 months'}
              </span>
            </div>
          </div>

          {tenureHasError && (
            <p id="loan-tenure-error" className="field-error" role="alert">
              <AlertCircle size={15} className="field-error__icon" aria-hidden="true" />
              <span>{errors.tenure}</span>
            </p>
          )}
        </div>
      </form>
    </section>
  );
}

export default LoanInputs;
