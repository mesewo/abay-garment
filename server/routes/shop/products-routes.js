import express from "express";
import { z } from "zod";
import { validate, validateObjectId, objectIdSchema, paginationQuerySchema } from "../../middleware/validate.js";
import {
  getFilteredProducts,
  getProductDetails,
  getPublicStoreProducts,
  getStoreProductStock,
} from "../../controllers/shop/products-controller.js";

const router = express.Router();

router.get("/get", validate({ query: paginationQuerySchema().extend({ category: z.string().max(100).optional(), brand: z.string().max(100).optional(), sortBy: z.enum(["price-lowtohigh", "price-hightolow", "title-atoz", "title-ztoa"]).optional(), sellerId: objectIdSchema.optional() }) }), getFilteredProducts);
router.get("/get/:id", validateObjectId("id"), getProductDetails);
router.get("/public-store/:storeId/products", validate({ params: z.object({ storeId: objectIdSchema }).passthrough(), query: z.object({ page: z.coerce.number().int().positive().optional(), limit: z.coerce.number().int().positive().max(100).optional() }).passthrough() }), getPublicStoreProducts);
router.get("/store-product-stock/:productId/:storeId", validate({ params: z.object({ productId: objectIdSchema, storeId: objectIdSchema }).passthrough() }), getStoreProductStock);

export default router;
