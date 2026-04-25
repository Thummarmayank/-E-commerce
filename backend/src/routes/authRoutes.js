import express from "express";
import {
  getProfile,
  loginAdminUser,
  loginDeliveryPartner,
  loginUser,
  registerDeliveryPartner,
  registerUser,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/delivery/register", registerDeliveryPartner);
router.post("/login", loginUser);
router.post("/admin/login", loginAdminUser);
router.post("/delivery/login", loginDeliveryPartner);
router.get("/me", protect, getProfile);

export default router;
