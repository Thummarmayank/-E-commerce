import assert from "node:assert/strict";
import test from "node:test";
import { askGeminiCatalogAssistant } from "./geminiCatalogAssistant.js";

const products = [
  { _id: "phone", title: "Budget Phone", category: "Smartphones", description: "Reliable smartphone", price: 9000, countInStock: 3 },
  { _id: "expensive", title: "Premium Phone", category: "Smartphones", description: "High-end smartphone", price: 20000, countInStock: 2 },
];

test("sends the live catalog to Gemini without storing the interaction", async () => {
  let request;
  const fetcher = async (url, options) => {
    request = { url, options, body: JSON.parse(options.body) };
    return { ok: true, json: async () => ({
      status: "completed",
      steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ message: "The budget phone is available.", productIds: ["phone"], unavailableProductId: null }) }] }],
    }) };
  };

  const result = await askGeminiCatalogAssistant({ message: "phone under 10000", history: [], products, fetcher });
  assert.equal(request.url, "https://generativelanguage.googleapis.com/v1beta/interactions");
  assert.equal(request.body.model, process.env.GEMINI_MODEL || "gemini-3.5-flash-lite");
  assert.equal(request.body.store, false);
  assert.equal(request.body.response_format.mime_type, "application/json");
  assert.match(request.body.input, /Budget Phone/);
  assert.equal(result.mode, "ai");
  assert.deepEqual(result.products.map((product) => product._id), ["phone"]);
});

test("rejects Gemini suggestions outside the shopper's budget", async () => {
  const fetcher = async () => ({ ok: true, json: async () => ({
    status: "completed",
    steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ message: "Try this phone.", productIds: ["expensive"], unavailableProductId: null }) }] }],
  }) });

  const result = await askGeminiCatalogAssistant({ message: "phone under 10000", history: [], products, fetcher });
  assert.deepEqual(result.products, []);
  assert.match(result.message, /under Rs 10,000/);
});

test("rejects provider errors so catalog search can take over", async () => {
  const fetcher = async () => ({ ok: false, status: 429 });
  await assert.rejects(
    askGeminiCatalogAssistant({ message: "phone", history: [], products, fetcher }),
    /HTTP 429/
  );
});
