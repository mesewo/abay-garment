import express from "express";
import { validateObjectId } from "../../middleware/validate.js";
import { getAllStores, getStoreById } from "../../controllers/shop/store-controller.js";

const router = express.Router();

router.get("/", getAllStores);
router.get("/:storeId", validateObjectId("storeId"), getStoreById);

export default router;
