import logger from "../utils/logger.js";
import Order from "../models/Order.js";
import { changeOrderStatus } from "../helpers/order-status.js";
import { getPagination } from "../middleware/validate.js";

export const createOrdersController = ({ actorRole }) => {
  const getAllOrdersOfAllUsers = async (req, res) => {
    try {
      const { page, limit, skip } = getPagination(req.query);
      const [orders, total] = await Promise.all([
        Order.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Order.countDocuments({}),
      ]);

      res.status(200).json({
        success: true,
        data: orders,
        page,
        limit,
        total,
      });
    } catch (e) {
      logger.info(e);
      res.status(500).json({
        success: false,
        message: "Some error occurred!",
      });
    }
  };

  const getOrderDetailsForAdmin = async (req, res) => {
    try {
      const { id } = req.params;

      const order = await Order.findById(id);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found!",
        });
      }

      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (e) {
      logger.info(e);
      res.status(500).json({
        success: false,
        message: "Some error occurred!",
      });
    }
  };

  const updateOrderStatus = async (req, res) => {
    try {
      const { id } = req.params;
      const { orderStatus } = req.body;

      const allowed = [
        "pending",
        "inProcess",
        "inShipping",
        "confirmed",
        "shipped",
        "delivered",
        "rejected",
      ];
      if (!allowed.includes(orderStatus)) {
        return res.status(400).json({
          success: false,
          message: `Status must be one of: ${allowed.join(", ")}`,
        });
      }

      const order = await Order.findById(id);

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found!",
        });
      }

      const result = await changeOrderStatus(order, orderStatus, actorRole);
      if (!result.ok) {
        return res.status(result.status).json({ success: false, message: result.message });
      }

      res.status(200).json({
        success: true,
        message: "Order status is updated successfully!",
      });
    } catch (e) {
      logger.info(e);
      res.status(500).json({
        success: false,
        message: "Some error occurred!",
      });
    }
  };

  return {
    getAllOrdersOfAllUsers,
    getOrderDetailsForAdmin,
    updateOrderStatus,
  };
};

export default { createOrdersController };
