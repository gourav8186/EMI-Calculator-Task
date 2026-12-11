import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { formatINR, formatINRCompact } from '../utils/formatters.js';

function formatPeriodLabel(month, totalMonths) {
  if (month === 0) {
    return 'Start';
  }
  if (totalMonths >= 24 && month % 12 === 0) {
    const yr = month / 12;
    return `Yr ${yr}`;
  }
  return `Mo ${month}`;
}

function buildXTicks(months, isCompact) {
  if (isCompact) {
    if (months <= 1) {
      return [0, months];
    }
    return [...new Set([0, Math.round(months / 2), months])];
  }

  const ticks = [0];

  if (months >= 24) {
    const totalYears = months / 12;
    const stepYears =
      totalYears <= 6 ? 1 : totalYears <= 15 ? 2 : totalYears <= 30 ? 5 : 10;

    for (let yr = stepYears; yr < totalYears; yr += stepYears) {
      const m = yr * 12;
      if ((months - m) / months >= 0.1) {
        ticks.push(m);
      }
    }
  } else if (months > 2) {
    const step = months <= 6 ? 1 : months <= 12 ? 3 : 4;
    for (let m = step; m < months; m += step) {
      if ((months - m) / months >= 0.12) {
        ticks.push(m);
      }
    }
  }

  ticks.push(months);
  return ticks;
}

function buildMilestonePoints(months) {
  const raw = [
    0,
    Math.round(months * 0.25),
    Math.round(months * 0.5),
    Math.round(months * 0.75),
    months,
  ];
  return [...new Set(raw)].sort((a, b) => a - b);
}

/**
 * Custom responsive SVG area chart tracking outstanding loan balance over time.
 */
function RepaymentJourney({ breakdown, isValid }) {
  const gradientId = useId();
  const titleId = useId();
  const descId = useId();
  const containerRef = useRef(null);

  const [containerWidth, setContainerWidth] = useState(820);
  const [hoveredMonth, setHoveredMonth] = useState(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry && entry.contentRect.width > 0) {
        setContainerWidth(Math.round(entry.contentRect.width));
      }
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, [isValid]);

  const isCompact = containerWidth < 520;
  const chartWidth = Math.max(240, containerWidth);
  const chartHeight = isCompact ? 220 : 276;
  const padding = useMemo(
    () => ({
      top: 22,
      right: isCompact ? 14 : 24,
      bottom: 38,
      left: isCompact ? 56 : 74,
    }),
    [isCompact]
  );

  const plotWidth = Math.max(120, chartWidth - padding.left - padding.right);
  const plotHeight = chartHeight - padding.top - padding.bottom;

  const chartData = useMemo(() => {
    if (!isValid || !breakdown) {
      return null;
    }

    const { principal, months, schedule } = breakdown;
    const points = [
      {
        month: 0,
        balance: principal,
        cumulativePrincipal: 0,
        cumulativeInterest: 0,
      },
      ...schedule.map((row) => ({
        month: row.month,
        balance: row.closingBalance,
        cumulativePrincipal: row.cumulativePrincipal,
        cumulativeInterest: row.cumulativeInterest,
      })),
    ];

    const xForMonth = (m) => padding.left + (m / months) * plotWidth;
    const yForBalance = (b) =>
      padding.top + (1 - (principal > 0 ? b / principal : 0)) * plotHeight;

    const lineCommands = points
      .map(
        (pt, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${xForMonth(pt.month).toFixed(2)} ${yForBalance(pt.balance).toFixed(2)}`
      )
      .join(' ');

    const baselineY = (padding.top + plotHeight).toFixed(2);
    const areaPath = `${lineCommands} L ${xForMonth(months).toFixed(2)} ${baselineY} L ${xForMonth(0).toFixed(2)} ${baselineY} Z`;

    const yTicks = [1, 0.75, 0.5, 0.25, 0].map((fraction) => ({
      value: principal * fraction,
      y: yForBalance(principal * fraction),
    }));

    const xTicks = buildXTicks(months, isCompact).map((month) => ({
      month,
      x: xForMonth(month),
      label: formatPeriodLabel(month, months),
    }));

    const milestones = buildMilestonePoints(months).map((month) => {
      const pt = points[month];
      return {
        ...pt,
        x: xForMonth(pt.month),
        y: yForBalance(pt.balance),
      };
    });

    const midpointMonth = Math.max(1, Math.floor(months / 2));

    return {
      principal,
      months,
      points,
      linePath: lineCommands,
      areaPath,
      yTicks,
      xTicks,
      milestones,
      midpointMonth,
      xForMonth,
      yForBalance,
    };
  }, [breakdown, isValid, isCompact, padding, plotWidth, plotHeight]);

  if (!isValid || !chartData) {
    return (
      <section className="card" aria-labelledby="repayment-journey-heading">
        <h2 id="repayment-journey-heading" className="section-title">
          Repayment Journey
        </h2>
        <p className="empty-state-message">
          Your outstanding balance curve will appear here once all loan inputs
          are valid.
        </p>
      </section>
    );
  }

  const {
    principal,
    months,
    points,
    linePath,
    areaPath,
    yTicks,
    xTicks,
    milestones,
    midpointMonth,
    xForMonth,
    yForBalance,
  } = chartData;

  const activeMonth =
    hoveredMonth !== null ? Math.min(months, Math.max(0, hoveredMonth)) : null;
  const inspectedMonth = activeMonth !== null ? activeMonth : midpointMonth;
  const inspectedPoint = points[inspectedMonth];
  const activePoint = activeMonth !== null ? points[activeMonth] : null;

  const updateMonthFromPointer = (clientX, currentTarget) => {
    const rect = currentTarget.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const svgX = ((clientX - rect.left) / rect.width) * chartWidth;
    const ratio = (svgX - padding.left) / plotWidth;
    const nextMonth = Math.round(Math.min(1, Math.max(0, ratio)) * months);
    setHoveredMonth(nextMonth);
  };

  const handleKeyDown = (event) => {
    const current = activeMonth !== null ? activeMonth : midpointMonth;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setHoveredMonth(Math.min(months, current + 1));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setHoveredMonth(Math.max(0, current - 1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setHoveredMonth(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setHoveredMonth(months);
    }
  };

  const tooltipWidth = 148;
  const tooltipHeight = 48;
  const activeX = activePoint ? xForMonth(activePoint.month) : 0;
  const activeY = activePoint ? yForBalance(activePoint.balance) : 0;
  const tooltipX = Math.min(
    chartWidth - padding.right - tooltipWidth,
    Math.max(
      padding.left,
      activeX > chartWidth * 0.62 ? activeX - tooltipWidth - 10 : activeX + 10
    )
  );
  const tooltipY = Math.min(
    padding.top + plotHeight - tooltipHeight - 4,
    Math.max(padding.top + 4, activeY - 24)
  );

  const midpointPoint = points[midpointMonth];
  const accessibleSummary = `Area chart showing outstanding loan balance decreasing from ${formatINR(principal)} at start to ${formatINR(midpointPoint.balance)} at month ${midpointMonth}, reaching ₹0.00 after ${months} monthly ${months === 1 ? 'payment' : 'payments'}.`;

  return (
    <section className="card" aria-labelledby="repayment-journey-heading">
      <div className="journey-header">
        <div>
          <h2 id="repayment-journey-heading" className="section-title">
            Repayment Journey
          </h2>
          <p className="section-subtitle">
            Outstanding loan balance reducing from start to final payment.
          </p>
        </div>

        <div className="journey-endpoints">
          <div className="journey-stat">
            <span className="journey-stat__label">Starting balance</span>
            <span className="journey-stat__value tabular-nums">
              {formatINR(principal, { decimals: 0 })}
            </span>
          </div>
          <div className="journey-stat">
            <span className="journey-stat__label">
              Midpoint (Mo {midpointMonth})
            </span>
            <span className="journey-stat__value tabular-nums">
              {formatINR(midpointPoint.balance, { decimals: 0 })}
            </span>
          </div>
          <div className="journey-stat">
            <span className="journey-stat__label">Final balance</span>
            <span className="journey-stat__value tabular-nums">₹0</span>
          </div>
        </div>
      </div>

      <div className="journey-chart-container">
        <div
          ref={containerRef}
          className="journey-svg-wrap"
          tabIndex={0}
          role="region"
          aria-label="Interactive repayment balance chart. Use Left and Right arrow keys to inspect monthly balances."
          onKeyDown={handleKeyDown}
          onBlur={() => setHoveredMonth(null)}
        >
          <svg
            className="journey-svg"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            role="img"
            aria-labelledby={`${titleId} ${descId}`}
            onPointerMove={(event) =>
              updateMonthFromPointer(event.clientX, event.currentTarget)
            }
            onPointerDown={(event) =>
              updateMonthFromPointer(event.clientX, event.currentTarget)
            }
            onPointerLeave={() => setHoveredMonth(null)}
          >
            <title id={titleId}>Outstanding Loan Balance Over Time</title>
            <desc id={descId}>{accessibleSummary}</desc>

            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#287D66" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#287D66" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines & Y-axis labels */}
            {yTicks.map((tick, index) => (
              <g key={index}>
                <line
                  x1={padding.left}
                  y1={tick.y}
                  x2={chartWidth - padding.right}
                  y2={tick.y}
                  stroke={tick.value === 0 ? '#C5D1C8' : '#E2E8E3'}
                  strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x={padding.left - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  fill="#66736D"
                  fontSize={isCompact ? '11' : '12'}
                  fontFamily="Inter, sans-serif"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatINRCompact(tick.value)}
                </text>
              </g>
            ))}

            {/* Area & balance line */}
            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path
              d={linePath}
              fill="none"
              stroke="#123F36"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Key milestone markers (Start, 25%, 50%, 75%, Final Zero) */}
            {milestones.map((ms) => (
              <circle
                key={ms.month}
                cx={ms.x}
                cy={ms.y}
                r={ms.month === 0 || ms.month === months ? 4.5 : 3.25}
                fill={ms.month === months ? '#D4F89D' : '#FFFFFF'}
                stroke="#123F36"
                strokeWidth="2"
              />
            ))}

            {/* X-axis labels */}
            {xTicks.map((tick) => (
              <text
                key={tick.month}
                x={tick.x}
                y={chartHeight - 10}
                textAnchor={
                  tick.month === 0
                    ? 'start'
                    : tick.month === months
                      ? 'end'
                      : 'middle'
                }
                fill="#66736D"
                fontSize={isCompact ? '11' : '12'}
                fontFamily="Inter, sans-serif"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {tick.label}
              </text>
            ))}

            {/* Interactive inspection crosshair & SVG tooltip */}
            {activePoint && (
              <g pointerEvents="none">
                <line
                  x1={activeX}
                  y1={padding.top}
                  x2={activeX}
                  y2={padding.top + plotHeight}
                  stroke="#287D66"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={activeX}
                  cy={activeY}
                  r="6"
                  fill="#D4F89D"
                  stroke="#123F36"
                  strokeWidth="2.5"
                />
                <g transform={`translate(${tooltipX}, ${tooltipY})`}>
                  <rect
                    width={tooltipWidth}
                    height={tooltipHeight}
                    rx="10"
                    fill="#123F36"
                  />
                  <text
                    x="12"
                    y="19"
                    fill="#C9D8D2"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="Inter, sans-serif"
                  >
                    {activePoint.month === 0
                      ? 'Loan start (Month 0)'
                      : `After month ${activePoint.month}`}
                  </text>
                  <text
                    x="12"
                    y="37"
                    fill="#D4F89D"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="Manrope, sans-serif"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {formatINR(activePoint.balance)}
                  </text>
                </g>
              </g>
            )}
          </svg>
        </div>

        <div className="journey-inspector" aria-live="polite">
          <span className="journey-inspector__period tabular-nums">
            {inspectedPoint.month === 0
              ? 'Month 0 (Start)'
              : `Month ${inspectedPoint.month} of ${months}`}
          </span>

          <div className="journey-inspector__metrics tabular-nums">
            <span>
              Remaining balance:{' '}
              <strong>{formatINR(inspectedPoint.balance)}</strong>
            </span>
            <span>
              Principal paid:{' '}
              <strong>{formatINR(inspectedPoint.cumulativePrincipal)}</strong>
            </span>
            <span>
              Interest paid:{' '}
              <strong>{formatINR(inspectedPoint.cumulativeInterest)}</strong>
            </span>
          </div>
        </div>

        <p className="journey-hint">
          Hover, tap, or focus the chart and press Left/Right arrow keys to
          inspect any month.
        </p>
      </div>
    </section>
  );
}

export default RepaymentJourney;
