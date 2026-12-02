import express from "express";
import inventoryController from "../../controllers/store-keeper/inventory-controller.js";
import { storekeeperAuthMiddleware } from "../../controllers/auth/auth-controller.js";
import { validateObjectId } from "../../middleware/validate.js";
import { validate, paginationQuerySchema } from "../../middleware/validate.js";
import { z } from "zod";

const router = express.Router();

// Get all products in inventory
router.get("/", validate({ query: paginationQuerySchema().extend({ filter: z.enum(["low-stock"]).optional() }) }), storekeeperAuthMiddleware, inventoryController.getInventory);

// Update stock for a product
router.put("/:productId", validateObjectId("productId"), storekeeperAuthMiddleware, inventoryController.updateStock);

export default router;
