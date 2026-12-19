import { buildCatalogInput, buildCatalogReply, catalogInstructions, replySchema } from "./catalogAssistant.js";

const askGeminiCatalogAssistant = async ({ message, history, products, fetcher = fetch }) => {
  const response = await fetcher("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY,
      "Api-Revision": "2026-05-20",
    },
    body: JSON.stringify({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      store: false,
      system_instruction: catalogInstructions,
      input: buildCatalogInput({ message, history, products }),
      response_format: { type: "text", mime_type: "application/json", schema: replySchema },
      generation_config: { max_output_tokens: 350 },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned HTTP ${response.status}`);
  }
  const result = await response.json();
  const output = result.steps?.filter((step) => step.type === "model_output").at(-1);
  const outputText = output?.content?.filter((item) => item.type === "text").map((item) => item.text).join("");
  if (result.status !== "completed" || !outputText) {
    throw new Error("Assistant response was incomplete");
  }
  return buildCatalogReply({ products, reply: JSON.parse(outputText), request: message });
};

export { askGeminiCatalogAssistant };
