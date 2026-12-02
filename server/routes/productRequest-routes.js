import express from "express";
import { z } from "zod";
import { validate, validateObjectId, objectIdSchema, paginationQuerySchema } from "../middleware/validate.js";
import {
  requestProduct,
  approveProductRequest,
  rejectProductRequest,
  getAllRequests,
  getMyRequests,
  getProductRequestTrend,
  markRequestDelivered,
} from "../controllers/productRequest-controller.js";
import { storekeeperAuthMiddleware, sellerAuthMiddleware, buyerOrSellerAuthMiddleware } from "../controllers/auth/auth-controller.js"; // Adjust if your auth paths differ

const router = express.Router();

router.get("/", validate({ query: paginationQuerySchema() }), storekeeperAuthMiddleware, getAllRequests);
router.post("/request", validate({ body: z.object({ productId: objectIdSchema, storeId: objectIdSchema.optional(), quantity: z.coerce.number().int().positive(), isBulk: z.boolean().optional(), addressInfo: z.object({ address: z.string().optional(), phone: z.string().optional() }).passthrough().optional() }).passthrough() }), buyerOrSellerAuthMiddleware, requestProduct);
router.put("/deliver/:requestId", validateObjectId("requestId"), storekeeperAuthMiddleware, markRequestDelivered);
router.put("/approve/:requestId", validateObjectId("requestId"), storekeeperAuthMiddleware, approveProductRequest); // Storekeeper
router.put("/reject/:requestId", validateObjectId("requestId"), storekeeperAuthMiddleware, rejectProductRequest); // Storekeeper
router.get("/me", sellerAuthMiddleware, getMyRequests);
router.get("/trend", storekeeperAuthMiddleware, getProductRequestTrend);

export default router;
