const CURRENCY_SYMBOL = process.env.CURRENCY_SYMBOL || 'Rs.';

function formatPrice(amount) {
  if (amount == null) return '';
  const num = Number(amount);
  if (Number.isNaN(num)) return String(amount);
  // Use en-IN formatting for thousands separators
  const formatted = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(num);
  return `${CURRENCY_SYMBOL} ${formatted}`;
}

module.exports = {
  formatPrice,
  CURRENCY_SYMBOL
};
