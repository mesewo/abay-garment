import express from "express";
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
router.get("/", validate({ query: paginationQuerySchema() }), storekeeperAuthMiddleware, getStores);
router.get("/:id", validateObjectId("id"), storekeeperAuthMiddleware, getStoreById);
router.put("/:storeId/sellers", validateObjectId("storeId"), storekeeperAuthMiddleware, updateStoreSellers);
router.put("/:id", validateObjectId("id"), storekeeperAuthMiddleware, updateStore);
router.delete("/:id", validateObjectId("id"), storekeeperAuthMiddleware, deleteStore);

export default router;
