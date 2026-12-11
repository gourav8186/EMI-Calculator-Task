import { formatDurationLabel, formatINR } from '../utils/formatters.js';

/**
 * Forest-green primary estimate card displaying monthly EMI and payment count.
 */
function LoanSummary({ breakdown, isValid }) {
  return (
    <section
      className="emi-card"
      aria-labelledby="your-estimate-heading"
      aria-live="polite"
      aria-atomic="true"
    >
      <p className="emi-card__eyebrow">Your Estimate</p>
      <h2 id="your-estimate-heading" className="emi-card__title">
        Monthly commitment
      </h2>

      {isValid && breakdown ? (
        <>
          <p className="emi-card__value tabular-nums">
            {formatINR(breakdown.monthlyEmi)}
          </p>
          <p className="emi-card__caption">Estimated EMI per month</p>

          <div className="emi-card__meta">
            <div className="emi-meta-item">
              <span className="emi-meta-label">Total monthly payments</span>
              <span className="emi-meta-value tabular-nums">
                {breakdown.months}{' '}
                {breakdown.months === 1 ? 'payment' : 'payments'}
              </span>
            </div>

            <div className="emi-meta-item">
              <span className="emi-meta-label">Repayment duration</span>
              <span className="emi-meta-value tabular-nums">
                {formatDurationLabel(breakdown.months)}
              </span>
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="emi-card__value tabular-nums" aria-label="Unavailable">
            —
          </p>
          <p className="emi-card__invalid">
            Fix the highlighted loan inputs to calculate your monthly EMI and
            repayment schedule.
          </p>
        </>
      )}
    </section>
  );
}

export default LoanSummary;
