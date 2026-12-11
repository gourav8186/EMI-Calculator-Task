const currencyFormatters = new Map();
const numberFormatters = new Map();

function normalizeZero(value) {
  return Object.is(value, -0) || Math.abs(value) < 1e-9 ? 0 : value;
}

function getCurrencyFormatter(decimals) {
  if (!currencyFormatters.has(decimals)) {
    currencyFormatters.set(
      decimals,
      new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    );
  }
  return currencyFormatters.get(decimals);
}

function getNumberFormatter(maxDecimals) {
  if (!numberFormatters.has(maxDecimals)) {
    numberFormatters.set(
      maxDecimals,
      new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: maxDecimals,
      })
    );
  }
  return numberFormatters.get(maxDecimals);
}

/**
 * Formats a numeric value in Indian Rupees using the en-IN locale.
 */
export function formatINR(value, { decimals = 2 } = {}) {
  if (!Number.isFinite(value)) {
    return '₹0.00';
  }
  const cleanValue = normalizeZero(value);
  return getCurrencyFormatter(decimals).format(cleanValue);
}

/**
 * Formats compact Indian Rupee labels for chart axes (e.g., ₹5L, ₹1Cr, ₹50K).
 */
export function formatINRCompact(value) {
  if (!Number.isFinite(value)) {
    return '₹0';
  }
  const cleanValue = normalizeZero(value);
  if (cleanValue === 0) {
    return '₹0';
  }
  if (cleanValue >= 10000000) {
    const crores = cleanValue / 10000000;
    return `₹${Number(crores.toFixed(crores % 1 === 0 ? 0 : 1))}Cr`;
  }
  if (cleanValue >= 100000) {
    const lakhs = cleanValue / 100000;
    return `₹${Number(lakhs.toFixed(lakhs % 1 === 0 ? 0 : 1))}L`;
  }
  if (cleanValue >= 1000) {
    const thousands = cleanValue / 1000;
    return `₹${Number(thousands.toFixed(thousands % 1 === 0 ? 0 : 1))}K`;
  }
  return formatINR(cleanValue, { decimals: 0 });
}

/**
 * Formats a number using Indian grouping (en-IN) without currency symbol.
 */
export function formatNumberIN(value, { maxDecimals = 2 } = {}) {
  if (!Number.isFinite(value)) {
    return '0';
  }
  return getNumberFormatter(maxDecimals).format(normalizeZero(value));
}

/**
 * Formats a percentage value cleanly.
 */
export function formatPercent(value, decimals = 1) {
  if (!Number.isFinite(value)) {
    return '0.0%';
  }
  return `${normalizeZero(value).toFixed(decimals)}%`;
}

/**
 * Formats total repayment duration in human-readable form.
 */
export function formatDurationLabel(months) {
  if (!Number.isInteger(months) || months < 1) {
    return '0 months';
  }
  const years = Math.floor(months / 12);
  const remMonths = months % 12;

  const parts = [];
  if (years > 0) {
    parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  }
  if (remMonths > 0) {
    parts.push(`${remMonths} ${remMonths === 1 ? 'month' : 'months'}`);
  }

  return parts.join(' ');
}
