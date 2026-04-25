const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const formatCurrency = (value = 0) => {
  const parsed = Number(value);
  return INR_FORMATTER.format(Number.isFinite(parsed) ? parsed : 0);
};

const formatCurrencyRange = (minValue, maxValue) => {
  const hasMin = minValue !== "" && minValue !== null && minValue !== undefined;
  const hasMax = maxValue !== "" && maxValue !== null && maxValue !== undefined;

  const minLabel = hasMin ? formatCurrency(minValue) : formatCurrency(0);
  const maxLabel = hasMax ? formatCurrency(maxValue) : "Any";

  return `${minLabel} - ${maxLabel}`;
};

export { formatCurrency, formatCurrencyRange };
