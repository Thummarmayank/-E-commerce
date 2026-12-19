import assert from "node:assert/strict";
import test from "node:test";
import { answerStoreQuestion } from "./storeHelp.js";

test("explains the actual return request flow without inventing a refund policy", () => {
  const reply = answerStoreQuestion("retr police for oder");
  assert.equal(reply.action.href, "/orders");
  assert.match(reply.message, /Request Return/);
  assert.match(reply.message, /not published/);
});

test("explains how to place an order", () => {
  const reply = answerStoreQuestion("how to buy an item");
  assert.equal(reply.action.href, "/");
  assert.match(reply.message, /Cash on Delivery/);
});

test("understands a misspelled how-to-buy question", () => {
  const reply = answerStoreQuestion("how to by");
  assert.equal(reply.mode, "help");
  assert.match(reply.message, /add it to your cart/);
});

test("does not invent a reason for a cancelled order with misspellings", () => {
  const reply = answerStoreQuestion("why my oeder cancle");
  assert.equal(reply.action.href, "/orders");
  assert.match(reply.message, /can't see why/);
});

test("points delivery and tracking questions to private order history", () => {
  const reply = answerStoreQuestion("where is my oder delivery");
  assert.equal(reply.action.href, "/orders");
  assert.match(reply.message, /estimated delivery date/);
});

test("answers shipping cost from the checkout rules", () => {
  const reply = answerStoreQuestion("is shipping free");
  assert.match(reply.message, /Rs 49/);
  assert.match(reply.message, /Rs 799/);
});

test("leaves product requests for the catalog assistant", () => {
  assert.equal(answerStoreQuestion("phone under 1000"), null);
  assert.equal(answerStoreQuestion("I want to order a phone"), null);
});
