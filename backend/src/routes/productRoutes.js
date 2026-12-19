import express from "express";
import {
  createProduct,
  deleteProduct,
  getCategories,
  getProductById,
  getProducts,
  getRecommendations,
  updateProduct,
} from "../controllers/productController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";
import { rateLimit } from "express-rate-limit";
import { chatWithCatalog } from "../controllers/assistantController.js";

const router = express.Router();

router.route("/").get(getProducts).post(protect, adminOnly, createProduct);
router.route("/categories").get(getCategories);
router.post("/chat", rateLimit({ windowMs: 60 * 1000, limit: 12, standardHeaders: "draft-8", legacyHeaders: false }), chatWithCatalog);
router.get("/recommendations", getRecommendations);
router.route("/:id").get(getProductById).put(protect, adminOnly, updateProduct).delete(protect, adminOnly, deleteProduct);

export default router;
