import express from "express";
import { validateObjectId, validate, paginationQuerySchema } from "../../middleware/validate.js";
import {
  getAllOrdersOfAllUsers,
  getOrderDetailsForAdmin,
  updateOrderStatus,
} from "../../controllers/factman/orders-controller.js";

const router = express.Router();

router.get("/get", validate({ query: paginationQuerySchema() }), getAllOrdersOfAllUsers);
router.get("/details/:id", validateObjectId("id"), getOrderDetailsForAdmin);
router.put("/update/:id", validateObjectId("id"), updateOrderStatus);

export default router;
