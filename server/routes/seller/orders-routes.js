import express from "express";
import { validateObjectId } from "../../middleware/validate.js";
import {
  getAllOrdersOfSeller,
  getOrderDetailsForSeller,
  updateOrderStatusForSeller,
} from "../../controllers/seller/order-controller.js";


const router = express.Router();

// Get all orders for a seller
router.get("/get", getAllOrdersOfSeller);

// Get details for a specific order
router.get("/details/:id", validateObjectId("id"), getOrderDetailsForSeller);

// Update order status
router.put("/update/:id", validateObjectId("id"), updateOrderStatusForSeller);

export default router;
