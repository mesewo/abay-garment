import { createOrdersController } from "../orders-controller.js";

export const {
  getAllOrdersOfAllUsers,
  getOrderDetailsForAdmin,
  updateOrderStatus,
} = createOrdersController({ actorRole: "admin" });

export default {
  getAllOrdersOfAllUsers,
  getOrderDetailsForAdmin,
  updateOrderStatus,
};
