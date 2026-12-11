import { formatINR, formatPercent } from '../utils/formatters.js';

/**
 * Financial insight card highlighting principal progress after the first 12 payments
 * (or the full loan tenure when shorter than 12 months).
 */
function RepaymentMilestone({ breakdown, isValid }) {
  if (!isValid || !breakdown) {
    return (
      <section className="card" aria-labelledby="milestone-heading">
        <h2 id="milestone-heading" className="section-title">
          First Repayment Milestone
        </h2>
        <p className="empty-state-message">
          First-year principal progress and remaining balance will appear once
          your loan parameters are valid.
        </p>
      </section>
    );
  }

  const { milestone } = breakdown;
  const periodLabel = milestone.isFullTenure
    ? `Full tenure (${milestone.months} ${milestone.months === 1 ? 'payment' : 'payments'})`
    : 'First 12 payments (Year 1)';

  return (
    <section className="card" aria-labelledby="milestone-heading">
      <div className="milestone-header">
        <div>
          <h2 id="milestone-heading" className="section-title">
            First Repayment Milestone
          </h2>
          <p className="section-subtitle">
            {milestone.isFullTenure
              ? `Complete principal repayment snapshot across your ${milestone.months}-month tenure.`
              : 'How much of your original loan principal you clear in the first 12 monthly payments.'}
          </p>
        </div>

        <span className="milestone-badge">{periodLabel}</span>
      </div>

      <div className="milestone-grid">
        <div className="milestone-metric">
          <p className="milestone-metric__label">Principal repaid</p>
          <p className="milestone-metric__value tabular-nums">
            {formatINR(milestone.principalRepaid)}
          </p>
        </div>

        <div className="milestone-metric">
          <p className="milestone-metric__label">Remaining loan balance</p>
          <p className="milestone-metric__value tabular-nums">
            {formatINR(milestone.remainingBalance)}
          </p>
        </div>

        <div className="milestone-metric">
          <p className="milestone-metric__label">Principal cleared</p>
          <p className="milestone-metric__value tabular-nums">
            {formatPercent(milestone.principalRepaidPercent)}
          </p>
        </div>
      </div>

      <div className="milestone-progress">
        <div className="milestone-progress__head">
          <span>
            Principal repaid after {milestone.months}{' '}
            {milestone.months === 1 ? 'payment' : 'payments'}
          </span>
          <strong className="tabular-nums">
            {formatPercent(milestone.principalRepaidPercent)}
          </strong>
        </div>

        <div
          className="milestone-progress__track"
          role="progressbar"
          aria-label="Percentage of principal repaid at first milestone"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Number(milestone.principalRepaidPercent.toFixed(1))}
        >
          <div
            className="milestone-progress__fill"
            style={{ width: `${milestone.principalRepaidPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}

export default RepaymentMilestone;
