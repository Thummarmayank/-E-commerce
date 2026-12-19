const helpReply = (message, label, href) => ({
  message,
  products: [],
  unavailable: null,
  mode: "help",
  action: { label, href },
});

const answerStoreQuestion = (question) => {
  const text = question.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

  if (/\b(?:return|returns|retur|retr|refund)\b/.test(text)) {
    return helpReply(
      "After your order is marked Delivered, open My Orders and select Request Return. An admin reviews the request. A refund window or refund method is not published on this site.",
      "My Orders",
      "/orders"
    );
  }

  if (/\b(?:cancel|cancellation)\b/.test(text)) {
    return helpReply(
      "Before delivery, open My Orders and select Request Cancel. An admin reviews the request; sending it does not immediately cancel the order.",
      "My Orders",
      "/orders"
    );
  }

  if (/\b(?:how|steps|place)\b.*\b(?:buy|purchase|order)\b|\b(?:buy|purchase)\b.*\b(?:how|steps)\b/.test(text)) {
    return helpReply(
      "Choose a product and add it to your cart. Open Cart, proceed to Checkout, sign in, enter your shipping address, and place the Cash on Delivery order.",
      "Shop products",
      "/"
    );
  }

  if (/\b(?:payment|pay|cod|cash on delivery)\b/.test(text)) {
    return helpReply("Checkout currently uses Cash on Delivery. The total is shown before you place the order.", "View cart", "/cart");
  }

  if (/\b(?:shipping|delivery|deliver|delive)\b/.test(text) && /\b(?:fee|cost|charge|price|free)\b/.test(text)) {
    return helpReply("Shipping costs Rs 49 for orders below Rs 799 and is free from Rs 799. The cart shows the final shipping amount.", "View cart", "/cart");
  }

  if (/\b(?:delivery|deliver|delive|track|tracking|status|eta|arrive|arrival)\b|\b(?:where|my)\b.*\b(?:order|oder)\b/.test(text)) {
    return helpReply(
      "Sign in and open My Orders to see your order status and estimated delivery date. The estimate can change, and I cannot see private order details in this chat.",
      "My Orders",
      "/orders"
    );
  }

  return null;
};

export { answerStoreQuestion };
