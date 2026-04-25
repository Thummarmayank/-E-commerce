import express from "express";
import { getDeliveryPartners, updateDeliveryPartnerApproval } from "../controllers/deliveryPartnerController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").get(protect, adminOnly, getDeliveryPartners);
router.route("/:id/approval").put(protect, adminOnly, updateDeliveryPartnerApproval);

export default router;
