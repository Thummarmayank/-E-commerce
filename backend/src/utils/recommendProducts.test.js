import assert from "node:assert/strict";
import test from "node:test";
import { recommendProducts } from "./recommendProducts.js";

const products = [
  { _id: "1", title: "Classic White Sneakers", category: "Footwear", description: "Everyday shoes", price: 2999, countInStock: 0 },
  { _id: "2", title: "Running Sneakers", category: "Footwear", description: "Running shoes", price: 2499, countInStock: 8 },
  { _id: "3", title: "Face Moisturizer", category: "Skin Care", description: "Lotion for dry skin", price: 850, countInStock: 6 },
  { _id: "4", title: "Budget Phone", category: "Smartphones", description: "Mobile phone", price: 9000, countInStock: 4 },
  { _id: "5", title: "Everyday Shoes", category: "Footwear", description: "Casual shoes", price: 500, countInStock: 3 },
  { _id: "6", title: "Phone Charger", category: "Mobile Accessories", description: "Fast charging adapter", price: 700, countInStock: 5 },
  { _id: "7", title: "Charger SXT RWD", category: "Vehicle", description: "Sports car", price: 500000, countInStock: 2 },
  { _id: "8", title: "Red Shoes", category: "Womens Shoes", description: "Comfortable shoes", price: 2500, countInStock: 4 },
  { _id: "9", title: "Black Shoes", category: "Mens Shoes", description: "Comfortable shoes", price: 2500, countInStock: 4 },
];

test("recommends an available product for a stated need", () => {
  const result = recommendProducts(products, "I need something for dry skin");
  assert.equal(result.products[0]._id, "3");
  assert.equal(result.unavailable, null);
});

test("offers an available alternative for an out-of-stock item", () => {
  const result = recommendProducts(products, "Do you have Classic White Sneakers?");
  assert.equal(result.unavailable._id, "1");
  assert.equal(result.products[0]._id, "2");
});

test("keeps suggestions within the requested price", () => {
  const result = recommendProducts(products, "phone under 1000");
  assert.deepEqual(result.products, []);
});

test("handles a price-only request with currency after the amount", () => {
  const result = recommendProducts(products, "I an nee and 1000 rs item");
  assert.ok(result.products.length);
  assert.ok(result.products.every((product) => product.price <= 1000 && product.countInStock > 0));
  assert.match(result.message, /under Rs 1,000/);
});

test("handles a misspelled budget request", () => {
  const result = recommendProducts(products, "Andeer 1000 item");
  assert.ok(result.products.length);
  assert.ok(result.products.every((product) => product.price <= 1000));
});

test("does not suggest unrelated expensive products when nothing fits the budget", () => {
  const result = recommendProducts(products, "item under 100");
  assert.deepEqual(result.products, []);
  assert.match(result.message, /couldn't find available products under Rs 100/);
});

test("does not confuse a phone charger with a vehicle", () => {
  const result = recommendProducts(products, "charger");
  assert.equal(result.products[0]._id, "6");
  assert.equal(result.products.some((product) => product._id === "7"), false);
});

test("suggests charging accessories for a low battery", () => {
  const result = recommendProducts(products, "my battery is low");
  assert.equal(result.products[0]._id, "6");
});

test("does not invent a suggestion for unrelated text", () => {
  const result = recommendProducts(products, "hello");
  assert.deepEqual(result.products, []);
});

test("does not turn a how-to-buy question into product suggestions", () => {
  const result = recommendProducts(products, "how to by");
  assert.deepEqual(result.products, []);
});

test("keeps gendered shoe suggestions in the requested category", () => {
  const mens = recommendProducts(products, "men shoes");
  const womens = recommendProducts(products, "women shoes");
  assert.ok(mens.products.length);
  assert.ok(womens.products.length);
  assert.equal(mens.products.some((product) => product.category === "Womens Shoes"), false);
  assert.equal(womens.products.some((product) => product.category === "Mens Shoes"), false);
});
