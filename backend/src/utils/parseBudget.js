const BUDGET_PATTERN = /(?:\b(?:under|below|less\s+than|up\s+to|within|budget(?:\s+of)?|andeer|ander|ande)\s*(?:rs\.?|inr|rupees?|₹)?\s*(\d[\d,]*)\b(?:\s*(?:rs\.?|inr|rupees?))?|\b(?:rs\.?|inr|rupees?)\s*(\d[\d,]*)\b|₹\s*(\d[\d,]*)\b|\b(\d[\d,]*)\s*(?:rs\.?|inr|rupees?)\b)/i;

const parseBudget = (query) => {
  const match = query.match(BUDGET_PATTERN);
  return {
    maxPrice: match ? Number((match[1] || match[2] || match[3] || match[4]).replaceAll(",", "")) : null,
    request: match ? query.replace(match[0], " ") : query,
  };
};

export { parseBudget };
