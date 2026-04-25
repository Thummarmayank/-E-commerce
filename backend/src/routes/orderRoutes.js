import express from "express";
import {
  assignDeliveryPartner,
  createOrder,
  getAllOrders,
  getAssignedOrdersForDeliveryPartner,
  getMyOrders,
  markOrderDeliveredByPartner,
  requestOrderAction,
  updateDeliveryAssignmentResponse,
  updateDeliveryEstimate,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { adminOnly, deliveryPartnerOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(protect, createOrder);
router.route("/mine").get(protect, getMyOrders);
router.route("/admin").get(protect, adminOnly, getAllOrders);
router.route("/delivery/mine").get(protect, deliveryPartnerOnly, getAssignedOrdersForDeliveryPartner);
router.route("/:id/request").put(protect, requestOrderAction);
router.route("/:id/status").put(protect, adminOnly, updateOrderStatus);
router.route("/:id/delivery-estimate").put(protect, adminOnly, updateDeliveryEstimate);
router.route("/:id/assign-delivery-partner").put(protect, adminOnly, assignDeliveryPartner);
router.route("/:id/delivery-response").put(protect, deliveryPartnerOnly, updateDeliveryAssignmentResponse);
router.route("/:id/delivery-complete").put(protect, deliveryPartnerOnly, markOrderDeliveredByPartner);

export default router;
