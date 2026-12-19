import assert from "node:assert/strict";
import test from "node:test";
import { askCatalogAssistant, buildCatalogReply } from "./catalogAssistant.js";

const products = [
  { _id: "sold-out", title: "White Sneakers", category: "Footwear", description: "Everyday shoes", price: 2999, countInStock: 0 },
  { _id: "in-stock", title: "Running Shoes", category: "Footwear", description: "Light running shoes", price: 2499, countInStock: 5 },
  { _id: "unrelated", title: "Coffee Mug", category: "Kitchen", description: "Ceramic mug", price: 399, countInStock: 8 },
  { _id: "womens", title: "Red Shoes", category: "Womens Shoes", description: "Comfortable shoes", price: 2499, countInStock: 5 },
  { _id: "mens", title: "Black Shoes", category: "Mens Shoes", description: "Comfortable shoes", price: 2499, countInStock: 5 },
];

test("validates AI product IDs against live stock and category", () => {
  const result = buildCatalogReply({
    products,
    reply: {
      message: "Try these.",
      productIds: ["sold-out", "made-up", "unrelated", "in-stock"],
      unavailableProductId: "sold-out",
    },
  });
  assert.equal(result.unavailable._id, "sold-out");
  assert.deepEqual(result.products.map((product) => product._id), ["in-stock"]);
  assert.match(result.message, /out of stock/);
});

test("sends current catalog and conversation to the model", async () => {
  let request;
  const client = { responses: { create: async (value) => {
    request = value;
    return { status: "completed", output_text: JSON.stringify({ message: "The running shoes fit your request.", productIds: ["in-stock"], unavailableProductId: null }) };
  } } };
  const result = await askCatalogAssistant({ message: "I need shoes", history: [{ role: "user", text: "For running" }], products, client });
  assert.equal(result.products[0]._id, "in-stock");
  assert.equal(result.mode, "ai");
  assert.equal(request.store, false);
  assert.equal(request.text.format.type, "json_schema");
  assert.match(request.input, /For running/);
  assert.match(request.input, /"inStock":false/);
});

test("drops AI suggestions above the shopper's budget", () => {
  const result = buildCatalogReply({
    products,
    request: "shoes under Rs 1000",
    reply: { message: "Try these shoes.", productIds: ["in-stock"], unavailableProductId: null },
  });
  assert.deepEqual(result.products, []);
});

test("drops AI suggestions above a budget written as amount then currency", () => {
  const result = buildCatalogReply({
    products,
    request: "1000 rs item",
    reply: { message: "Try these shoes.", productIds: ["in-stock"], unavailableProductId: null },
  });
  assert.deepEqual(result.products, []);
  assert.match(result.message, /couldn't find a matching in-stock product under Rs 1,000/);
});

test("drops AI shoe suggestions for the wrong gender", () => {
  const result = buildCatalogReply({
    products,
    request: "men shoes",
    reply: { message: "Try these shoes.", productIds: ["womens", "mens"], unavailableProductId: null },
  });
  assert.deepEqual(result.products.map((product) => product._id), ["mens"]);
});
