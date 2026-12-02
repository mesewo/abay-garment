import express from "express";
import { z } from "zod";
import { validate, passwordSchema } from "../../middleware/validate.js";
import {
  registerUser,
  loginUser,
  logoutUser,
  logoutAllSessions,
  authMiddleware,
  googleLogin,
  forgotPassword,
  resetPassword,
  verifyEmailOTP,
  resendOTP,
} from "../../controllers/auth/auth-controller.js";

const router = express.Router();
const email = z.string().trim().email().max(254);
const body = (shape) => z.object(shape).passthrough();

// Authentication routes
router.post("/register", validate({ body: body({ userName: z.string().trim().min(3).max(80), email, password: passwordSchema }) }), registerUser);
router.post("/login", validate({ body: body({ email, password: z.string().min(1).max(72) }) }), loginUser);
router.post("/logout", validate(), logoutUser);
router.post("/logout-all", validate(), authMiddleware, logoutAllSessions);
router.post("/google", validate({ body: body({ credential: z.string().min(1).max(10000) }) }), googleLogin);
router.post("/forgot-password", validate({ body: body({ email }) }), forgotPassword);
router.post("/reset-password", validate({ body: body({ token: z.string().min(1).max(256), password: passwordSchema }) }), resetPassword);
router.post("/verify-email-otp", validate({ body: body({ email, otp: z.string().regex(/^\d{6}$/) }) }), verifyEmailOTP);
router.post("/resend-otp", validate({ body: body({ email }) }), resendOTP);

// Protected route example using authMiddleware
router.get("/check-auth", validate(), authMiddleware, (req, res) => {
  const user = req.user;
  res.status(200).json({
    success: true,
    message: "Authenticated user!",
    user,
  });
});

export default router;
