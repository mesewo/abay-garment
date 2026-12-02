import express from "express";
import { z } from "zod";
import { validate, validateObjectId, objectIdSchema } from "../../middleware/validate.js";
import {
  addToBulkCart,
  updateBulkCartItemQty,
  deleteBulkCartItem,
  fetchBulkCartItems,
  // clearBulkCart,
} from "../../controllers/shop/bulkCart-controller.js";

const router = express.Router();

router.post("/add", validate({ body: z.object({ productId: objectIdSchema, quantity: z.coerce.number().int().positive() }).passthrough() }), addToBulkCart);
router.get("/get/:userId", validateObjectId("userId"), fetchBulkCartItems);
router.put("/update-cart", validate({ body: z.object({ productId: objectIdSchema, quantity: z.coerce.number().int().positive() }).passthrough() }), updateBulkCartItemQty);
router.delete("/:userId/:productId", validate({ params: z.object({ userId: objectIdSchema, productId: objectIdSchema }).passthrough() }), deleteBulkCartItem);
// router.delete("/clear/:userId", clearBulkCart);

export default router;
