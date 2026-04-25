const FREE_SHIPPING_THRESHOLD = 799;
const SHIPPING_FEE = 49;
const TAX_RATE = 0.18;

const calculateOrderSummary = (subtotal = 0) => {
  const parsedSubtotal = Number(subtotal) || 0;
  const shipping = parsedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const tax = parsedSubtotal * TAX_RATE;
  const total = parsedSubtotal + shipping + tax;

  return {
    shipping,
    tax,
    total,
  };
};

export { calculateOrderSummary, FREE_SHIPPING_THRESHOLD, SHIPPING_FEE, TAX_RATE };
