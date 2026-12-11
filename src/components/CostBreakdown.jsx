import { formatINR, formatPercent } from '../utils/formatters.js';

/**
 * White borrowing-cost breakdown card with principal vs. interest horizontal proportion bar.
 */
function CostBreakdown({ breakdown, isValid }) {
  if (!isValid || !breakdown) {
    return (
      <section className="card" aria-labelledby="cost-breakdown-heading">
        <h2 id="cost-breakdown-heading" className="section-title">
          Borrowing Cost Breakdown
        </h2>
        <p className="empty-state-message">
          Total principal, interest, and cost proportions appear once all inputs
          are valid.
        </p>
      </section>
    );
  }

  const {
    principal,
    totalInterest,
    totalRepayment,
    principalSharePercent,
    interestSharePercent,
  } = breakdown;

  return (
    <section className="card" aria-labelledby="cost-breakdown-heading">
      <h2 id="cost-breakdown-heading" className="section-title">
        Borrowing Cost Breakdown
      </h2>

      <ul className="breakdown-list">
        <li className="breakdown-row">
          <span className="breakdown-row__label">
            <span className="swatch swatch--principal" aria-hidden="true" />
            Principal amount
          </span>
          <span className="breakdown-row__value tabular-nums">
            {formatINR(principal)}
          </span>
        </li>

        <li className="breakdown-row">
          <span className="breakdown-row__label">
            <span className="swatch swatch--interest" aria-hidden="true" />
            Total interest
          </span>
          <span className="breakdown-row__value tabular-nums">
            {formatINR(totalInterest)}
          </span>
        </li>

        <li className="breakdown-row breakdown-row--total">
          <span className="breakdown-row__label">Total repayment amount</span>
          <span className="breakdown-row__value tabular-nums">
            {formatINR(totalRepayment)}
          </span>
        </li>
      </ul>

      <div className="proportion-block">
        <div
          className="proportion-bar"
          role="img"
          aria-label={`Principal accounts for ${formatPercent(principalSharePercent)} and total interest accounts for ${formatPercent(interestSharePercent)} of total repayment.`}
        >
          <div
            className="proportion-bar__principal"
            style={{ width: `${principalSharePercent}%` }}
          />
          {interestSharePercent > 0 && (
            <div
              className="proportion-bar__interest"
              style={{ width: `${interestSharePercent}%` }}
            />
          )}
        </div>

        <div className="proportion-legend">
          <span className="proportion-legend__item">
            <span className="swatch swatch--principal" aria-hidden="true" />
            <span>
              Principal{' '}
              <strong className="tabular-nums">
                {formatPercent(principalSharePercent)}
              </strong>
            </span>
          </span>

          <span className="proportion-legend__item">
            <span className="swatch swatch--interest" aria-hidden="true" />
            <span>
              Interest{' '}
              <strong className="tabular-nums">
                {formatPercent(interestSharePercent)}
              </strong>
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}

export default CostBreakdown;
