import { asyncHandler } from "../middleware/errorHandler.js";
import { currentUser, endSession } from "../middleware/session.js";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { registerUser, loginUser, getMe } from "../controllers/authController.js";
import { validateRegisterInput, validateLoginInput } from "../middleware/validate.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();
const limitAuthAttempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Try again in 15 minutes." },
});

router.post("/register", limitAuthAttempts, validateRegisterInput, registerUser);
router.post("/login", limitAuthAttempts, validateLoginInput, loginUser);
router.get("/me", protect, getMe);

router.get("/session", asyncHandler(async (req, res) => {
  res.json({ user: await currentUser(req) });
}));
router.post("/logout", asyncHandler(endSession));

export default router;
