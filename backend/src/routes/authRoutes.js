import express from "express";
import { getProfile, loginAdminUser, loginUser, registerUser, requestRegistrationOtp } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register/request-otp", requestRegistrationOtp);
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/admin/login", loginAdminUser);
router.get("/me", protect, getProfile);

export default router;
