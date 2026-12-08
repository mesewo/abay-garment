import express from "express";
import { z } from "zod";
import { validate, paginationQuerySchema } from "../../middleware/validate.js";
import { searchProducts } from "../../controllers/shop/search-controller.js";

const router = express.Router();

router.get("/:keyword", validate({ params: z.object({ keyword: z.string().min(1).max(50) }).passthrough(), query: paginationQuerySchema(50) }), searchProducts);

export default router;
