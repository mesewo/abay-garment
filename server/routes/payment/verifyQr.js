import logger from "../../utils/logger.js";
import express from "express";
import Order from "../../models/Order.js";
import { requireRole } from "../../middleware/auth.js";
import { validate, objectIdSchema } from "../../middleware/validate.js";
import { z } from "zod";

const router = express.Router();

const STAFF_ROLES = ["store_keeper", "seller", "admin", "accountant"];

router.get("/", validate({ query: z.object({ ref: z.string().min(1).max(200) }).passthrough() }), requireRole(...STAFF_ROLES), async (req, res) => {
  const { ref } = req.query;
  if (!ref) return res.status(400).json({ success: false, message: "Missing payment reference" });

  try {
    const order = await Order.findOne({ paymentId: ref });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    if (req.user.role === "seller" && String(order.seller) !== req.user.id) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    return res.json({
      orderId: order._id,
      paid: order.paymentStatus === "paid",
      cancelled: ["cancelled", "rejected"].includes(order.orderStatus),
      items: order.orderItems.map(({ title, quantity }) => ({ title, quantity })),
      isQRVerified: order.isQRVerified,
    });
  } catch (error) {
    logger.error("QR lookup error:", error);
    return res.status(500).json({ success: false, message: "Server error fetching order" });
  }
});

router.post("/verify", validate({ body: z.object({ orderId: objectIdSchema }).passthrough() }), requireRole(...STAFF_ROLES), async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) return res.status(400).json({ success: false, message: "Missing order ID" });

  try {
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    if (
      req.user.role === "seller" &&
      String(order.seller) !== req.user.id
    ) {
      return res.status(403).json({ success: false, message: "This order does not belong to you." });
    }

    if (order.paymentStatus !== "paid") {
      return res
        .status(400)
        .json({ success: false, message: "This order has not been paid for yet" });
    }

    // A cancelled or rejected order is waiting for a refund: never hand over goods.
    if (["cancelled", "rejected"].includes(order.orderStatus)) {
      return res
        .status(409)
        .json({ success: false, message: "This order was cancelled. Do not hand over the items." });
    }

    if (order.isQRVerified) {
      return res.json({ message: "Order was already verified", orderId: order._id });
    }

    order.isQRVerified = true;
    order.orderUpdateDate = new Date();
    await order.save();

    return res.json({ message: "Order marked as verified", orderId: order._id });
  } catch (error) {
    logger.error("QR verify error:", error);
    return res.status(500).json({ success: false, message: "Server error updating order" });
  }
});

export default router;
