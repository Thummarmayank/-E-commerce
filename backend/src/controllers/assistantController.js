import Product from "../models/Product.js";
import { askCatalogAssistant } from "../utils/catalogAssistant.js";
import { askGeminiCatalogAssistant } from "../utils/geminiCatalogAssistant.js";
import { recommendProducts } from "../utils/recommendProducts.js";
import { answerStoreQuestion } from "../utils/storeHelp.js";

const chatWithCatalog = async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > 250) {
    return res.status(400).json({ message: "Enter a request of up to 250 characters" });
  }

  const helpAnswer = answerStoreQuestion(message);
  if (helpAnswer) return res.status(200).json(helpAnswer);

  const history = Array.isArray(req.body?.history)
    ? req.body.history.slice(-6).filter((item) =>
        ["user", "assistant"].includes(item?.role) && typeof item?.text === "string" && item.text.length <= 500
      ).map(({ role, text }) => ({ role, text }))
    : [];
  const products = await Product.find().select("title description category price image countInStock").lean();

  if (process.env.GEMINI_API_KEY) {
    try {
      return res.status(200).json(await askGeminiCatalogAssistant({ message, history, products }));
    } catch (error) {
      console.error("Gemini catalog request failed:", error.status || error.message);
    }
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      return res.status(200).json(await askCatalogAssistant({ message, history, products }));
    } catch (error) {
      console.error("Catalog AI request failed:", error.status || error.message);
    }
  }

  return res.status(200).json({ ...recommendProducts(products, message), mode: "catalog" });
};

export { chatWithCatalog };
