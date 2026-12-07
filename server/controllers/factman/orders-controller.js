import { createOrdersController } from "../orders-controller.js";

export const {
  getAllOrdersOfAllUsers,
  getOrderDetailsForAdmin,
  updateOrderStatus,
} = createOrdersController({ actorRole: "factman" });

export default {
  getAllOrdersOfAllUsers,
  getOrderDetailsForAdmin,
  updateOrderStatus,
};
