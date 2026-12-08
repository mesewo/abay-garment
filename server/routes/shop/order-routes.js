import express from "express";
import { z } from "zod";
import { validate, validateObjectId, objectIdSchema } from "../../middleware/validate.js";
import { requireRole } from "../../middleware/auth.js";
import {
  createOrder,
  getAllOrdersByUser,
  getOrderDetails,
} from "../../controllers/shop/order-controller.js";

const router = express.Router();

router.post("/create", requireRole("buyer"), validate({ body: z.object({
  cartId: objectIdSchema.optional(),
  requestId: objectIdSchema.optional(),
  cartItems: z.array(z.object({ productId: objectIdSchema, storeId: objectIdSchema, quantity: z.coerce.number().int().positive() }).passthrough()).min(1),
  addressInfo: z.object({ address: z.string().min(1), city: z.string().min(1), pincode: z.string().min(1), phone: z.string().min(1) }).passthrough(),
  paymentMethod: z.enum(["cash", "chapa"]).optional(),
}).passthrough() }), createOrder);
router.get("/user/:userId", requireRole("buyer"), validate({ params: z.object({ userId: objectIdSchema }).passthrough() }), getAllOrdersByUser);
router.get("/details/:id", validateObjectId("id"), getOrderDetails);

export default router;
