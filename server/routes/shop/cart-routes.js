import express from "express";
import { z } from "zod";
import { validate, validateObjectId, objectIdSchema } from "../../middleware/validate.js";
import {
  addToCart,
  fetchCartItems,
  deleteCartItem,
  updateCartItemQty,
} from "../../controllers/shop/cart-controller.js";

const router = express.Router();

router.post("/add", validate({ body: z.object({ productId: objectIdSchema, storeId: objectIdSchema.optional(), quantity: z.coerce.number().int().positive(), isBulk: z.boolean().optional() }).passthrough() }), addToCart);
router.get("/get/:userId", validateObjectId("userId"), fetchCartItems);
router.put("/update-cart", validate({ body: z.object({ productId: objectIdSchema, storeId: objectIdSchema, quantity: z.coerce.number().int().positive() }).passthrough() }), updateCartItemQty);
router.delete("/:userId/:productId/:storeId", validate({ params: z.object({ userId: objectIdSchema, productId: objectIdSchema, storeId: objectIdSchema }).passthrough() }), deleteCartItem);

export default router;
