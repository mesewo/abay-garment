import express from "express";
import axios from "axios";
import mongoose from "mongoose";
import Order from "../../models/Order.js";
import { requireAuth } from "../../middleware/auth.js";

const router = express.Router();

router.post("/verify", requireAuth, async (req, res) => {
  const { reference, orderId } = req.body;

  if (!reference && !orderId) {
    return res.status(400).json({ error: "Missing transaction reference or order ID" });
  }
  if (!reference && !mongoose.isValidObjectId(orderId)) {
    return res.status(400).json({ error: "Invalid order ID" });
  }
  if (!process.env.CHAPA_SECRET_KEY) {
    return res.status(500).json({ error: "Payment provider is not configured" });
  }

  try {
    const order = reference
      ? await Order.findOne({ tx_ref: reference })
      : await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const isOwner = String(order.userId) === req.user.id;
    const isStaff = ["admin", "accountant"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({ error: "You cannot verify this payment" });
    }
    if (!order.tx_ref) {
      return res.status(400).json({ error: "Order has no transaction reference" });
    }

    const verificationReference = reference || order.tx_ref;
    const response = await axios.get(
      `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(verificationReference)}`,
      { headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` } }
    );

    const data = response.data;

    if (data.status !== "success" || data.data?.status !== "success") {
      return res.status(400).json({ error: "Payment not successful" });
    }

    // Chapa tells us the amount that was actually paid; make sure it matches.
    const paidAmount = Number(data.data.amount);
    if (Number.isFinite(paidAmount) && paidAmount + 0.01 < Number(order.totalAmount)) {
      return res.status(400).json({ error: "Paid amount does not match the order total" });
    }

    if (order.paymentStatus !== "paid") {
      order.paymentStatus = "paid";
      order.paymentId = verificationReference;
      order.paymentPaidAt = new Date();
      if (order.orderStatus === "pending") order.orderStatus = "confirmed";
      await order.save();
    }

    return res.json({
      success: true,
      message: "Payment verified and order updated",
      orderId: order._id,
    });
  } catch (error) {
    console.error("Payment verification error:", error.response?.data || error.message);
    return res.status(500).json({ error: "Server error verifying payment" });
  }
});

export default router;
