import express from "express";
import { z } from "zod";
import {
  createStore,
  getStores,
  getStoreById,
  updateStore,
  updateStoreSellers,
  deleteStore,
} from "../../controllers/store-keeper/store-controller.js";
import { storekeeperAuthMiddleware } from "../../controllers/auth/auth-controller.js";
import { validateObjectId, validate, paginationQuerySchema } from "../../middleware/validate.js";

const router = express.Router();

router.post("/", storekeeperAuthMiddleware, createStore);
router.get("/", validate({ query: paginationQuerySchema().extend({ search: z.string().max(100).optional() }) }), storekeeperAuthMiddleware, getStores);
router.get("/:id", validateObjectId("id"), storekeeperAuthMiddleware, getStoreById);
router.put("/:storeId/sellers", validateObjectId("storeId"), storekeeperAuthMiddleware, updateStoreSellers);
router.put("/:id", validateObjectId("id"), storekeeperAuthMiddleware, updateStore);
router.delete("/:id", validateObjectId("id"), storekeeperAuthMiddleware, deleteStore);

export default router;
