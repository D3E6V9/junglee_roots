export default function formatCurrency(amount) {
  const num = Number(amount) || 0;
  try {
    // Use Indian locale formatting with 2 decimal places
    return `Rs. ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  } catch (e) {
    return `Rs. ${num.toFixed(2)}`;
  }
}
