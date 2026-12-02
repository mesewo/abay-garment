import express from "express";
import { z } from "zod";
import { validate } from "../../middleware/validate.js";
import { searchProducts } from "../../controllers/shop/search-controller.js";

const router = express.Router();

router.get("/:keyword", validate({ params: z.object({ keyword: z.string().min(1).max(50) }).passthrough(), query: z.object({ page: z.coerce.number().int().positive().optional(), limit: z.coerce.number().int().positive().max(50).optional() }).passthrough() }), searchProducts);

export default router;
