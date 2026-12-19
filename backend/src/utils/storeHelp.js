const helpReply = (message, label, href) => ({
  message,
  products: [],
  unavailable: null,
  mode: "help",
  action: { label, href },
});

const TYPO_CORRECTIONS = new Map([
  ["oeder", "order"], ["oder", "order"],
  ["cancle", "cancel"], ["cancled", "cancel"], ["canceled", "cancel"], ["cancelled", "cancel"],
  ["delive", "delivery"], ["delivry", "delivery"],
  ["retur", "return"], ["retr", "return"],
]);

const answerStoreQuestion = (question) => {
  const text = question.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim().split(/\s+/)
    .map((word) => TYPO_CORRECTIONS.get(word) || word).join(" ");

  if (/\b(?:return|returns|refund)\b/.test(text)) {
    return helpReply(
      "After your order is marked Delivered, open My Orders and select Request Return. An admin reviews the request. A refund window or refund method is not published on this site.",
      "My Orders",
      "/orders"
    );
  }

  if (/\b(?:cancel|cancellation)\b/.test(text)) {
    if (/\b(?:why|reason|already)\b/.test(text)) {
      return helpReply(
        "I can't see why a specific order was cancelled in this chat. Open My Orders to confirm its status. An admin manages cancellation requests and order status.",
        "My Orders",
        "/orders"
      );
    }
    return helpReply(
      "Before delivery, open My Orders and select Request Cancel. An admin reviews the request; sending it does not immediately cancel the order.",
      "My Orders",
      "/orders"
    );
  }

  if (/\b(?:how|steps|place)\b.*\b(?:buy|purchase|order)\b|\bhow\s+to\s+by\b|\b(?:buy|purchase)\b.*\b(?:how|steps)\b/.test(text)) {
    return helpReply(
      "Choose a product and add it to your cart. Open Cart, proceed to Checkout, sign in, enter your shipping address, and place the Cash on Delivery order.",
      "Shop products",
      "/"
    );
  }

  if (/\b(?:payment|pay|cod|cash on delivery)\b/.test(text)) {
    return helpReply("Checkout currently uses Cash on Delivery. The total is shown before you place the order.", "View cart", "/cart");
  }

  if (/\b(?:shipping|delivery|deliver)\b/.test(text) && /\b(?:fee|cost|charge|price|free)\b/.test(text)) {
    return helpReply("Shipping costs Rs 49 for orders below Rs 799 and is free from Rs 799. The cart shows the final shipping amount.", "View cart", "/cart");
  }

  if (/\b(?:delivery|deliver|track|tracking|status|eta|arrive|arrival)\b|\b(?:where|my)\b.*\border\b/.test(text)) {
    return helpReply(
      "Sign in and open My Orders to see your order status and estimated delivery date. The estimate can change, and I cannot see private order details in this chat.",
      "My Orders",
      "/orders"
    );
  }

  return null;
};

export { answerStoreQuestion };
