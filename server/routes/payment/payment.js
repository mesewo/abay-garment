import logger from "../../utils/logger.js";
import express from "express";
import axios from "axios";
import mongoose from "mongoose";
import { requireAuth } from "../../middleware/auth.js";
import Order from "../../models/Order.js";
import { fromCents, isOrderPayable, sumToCents } from "../../helpers/payment-rules.js";
import { validate, objectIdSchema } from "../../middleware/validate.js";
import { z } from "zod";

const router = express.Router();

export const buildChapaReturnUrl = (clientUrl, txRef) => {
  const returnUrl = new URL("/shop/payment-success", clientUrl);
  // Keep the URL to one query parameter; Chapa can HTML-escape separators on redirect.
  returnUrl.searchParams.set("tx_ref", txRef);
  return returnUrl.toString();
};

router.post("/initiate", validate({ body: z.object({ orderId: objectIdSchema.optional(), tx_ref: z.string().min(1).max(200).optional() }).passthrough().refine((body) => body.orderId || body.tx_ref, "Order ID or transaction reference is required") }), requireAuth, async (req, res) => {
  try {
    const { orderId, tx_ref } = req.body;

    if (
      (tx_ref !== undefined && typeof tx_ref !== "string") ||
      (orderId !== undefined && typeof orderId !== "string")
    ) {
      return res.status(400).json({ success: false, message: "Invalid payment request." });
    }
    if (!orderId && !tx_ref) {
      return res.status(400).json({ success: false, message: "Transaction reference or order id is required." });
    }
    if (!process.env.CHAPA_SECRET_KEY) {
      return res
        .status(500)
        .json({ success: false, message: "Payment provider is not configured." });
    }

    const firstOrder = tx_ref
      ? await Order.findOne({ tx_ref })
      : mongoose.isValidObjectId(orderId)
        ? await Order.findById(orderId)
        : null;
    if (!firstOrder) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    const reference = firstOrder.tx_ref;
    if (!reference) {
      return res
        .status(409)
        .json({ success: false, message: "These orders are not available for payment." });
    }
    const orders = await Order.find({ tx_ref: reference });
    if (!orders.length || !orders.every((order) => String(order.userId) === req.user.id)) {
      return res
        .status(403)
        .json({ success: false, message: "You cannot pay for this order." });
    }
    const now = new Date();
    if (!orders.every((order) => isOrderPayable(order, now))) {
      return res
        .status(409)
        .json({ success: false, message: "These orders are not available for payment." });
    }

    const amount = fromCents(sumToCents(orders.map((order) => order.totalAmount)));
    if (!Number.isFinite(amount) || amount <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Order total is invalid." });
    }

    const [firstName = "Customer", ...rest] = (req.user.userName || "Customer").split(" ");
    const lastName = rest.join(" ") || "User";
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

    const response = await axios.post(
      "https://api.chapa.co/v1/transaction/initialize",
      {
        amount: String(amount),
        currency: "ETB",
        email: req.user.email,
        first_name: firstName,
        last_name: lastName,
        tx_ref: reference,
        return_url: buildChapaReturnUrl(clientUrl, reference),
        ...(process.env.API_PUBLIC_URL ? { callback_url: `${process.env.API_PUBLIC_URL.replace(/\/$/, "")}/api/payment/webhook` } : {}),
      },
      {
        headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` },
      }
    );

    return res.json(response.data);
  } catch (error) {
    logger.error("Chapa init error:", error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Could not start the payment. Please try again.",
    });
  }
});

export default router;
