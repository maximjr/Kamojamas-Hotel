

export function formatCurrency(amount: string | number, currency = 'NGN') {
  let numStr = String(amount).replace(/[^0-9.-]+/g, "");
  const num = parseFloat(numStr);
  if(isNaN(num)) return '₦0';
  return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0
  }).format(num);
}
