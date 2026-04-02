import express from "express";
import {
  createOrder,
  getAllOrders,
  getMyOrders,
  requestOrderAction,
  updateDeliveryEstimate,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(protect, createOrder);
router.route("/mine").get(protect, getMyOrders);
router.route("/admin").get(protect, adminOnly, getAllOrders);
router.route("/:id/request").put(protect, requestOrderAction);
router.route("/:id/status").put(protect, adminOnly, updateOrderStatus);
router.route("/:id/delivery-estimate").put(protect, adminOnly, updateDeliveryEstimate);

export default router;
