import express from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate, validateObjectId } from "../../middleware/validate.js";
import {
  createContactMessage,
  getContactMessages,
  updateContactMessageStatus,
} from "../../controllers/shop/contact-controller.js";

const router = express.Router();

router.post(
  "/",
  validate({
    body: z.object({
      name: z.string().trim().min(1).max(120),
      email: z.string().trim().email().max(254),
      subject: z.string().trim().min(1).max(160),
      message: z.string().trim().min(1).max(5000),
    }),
  }),
  createContactMessage
);
router.get("/inbox", requireAuth, requireRole("admin", "factman"), getContactMessages);
router.patch(
  "/inbox/:id",
  requireAuth,
  requireRole("admin", "factman"),
  validateObjectId("id"),
  validate({ body: z.object({ status: z.enum(["new", "in_progress", "resolved"]) }) }),
  updateContactMessageStatus
);

export default router;