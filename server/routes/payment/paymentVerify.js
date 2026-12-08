import logger from "../../utils/logger.js";
import crypto from "crypto";
import express from "express";
import axios from "axios";
import mongoose from "mongoose";
import Order from "../../models/Order.js";
import Cart from "../../models/Cart.js";
import BulkCart from "../../models/BulkCart.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate, objectIdSchema } from "../../middleware/validate.js";
import { z } from "zod";
import { markOrderNeedsRefund, reserveOrderStock } from "../../helpers/order-stock.js";
import { upsertRefundForOrder } from "../../helpers/refunds.js";
import {
  fromCents,
  isAmountSufficient,
  isTransientError,
  planPaidOrder,
  sumToCents,
} from "../../helpers/payment-rules.js";

const router = express.Router();

const PAID_FIELDS = (reference, now) => ({
  paymentStatus: "paid",
  paymentId: reference,
  paymentPaidAt: now,
});

/**
 * Records one paid order. Returns "confirmed" or "refund".
 * Every step is a conditional update, so running it twice (user + webhook at
 * the same time) is harmless.
 */
const settlePaidOrder = async (order, reference, now) => {
  // Happy path in ONE atomic update: still pending, stock still held.
  const direct = await Order.findOneAndUpdate(
    {
      _id: order._id,
      paymentStatus: { $ne: "paid" },
      orderStatus: "pending",
      stockReleased: { $ne: true },
    },
    {
      $set: {
        ...PAID_FIELDS(reference, now),
        orderStatus: "confirmed",
        orderUpdateDate: now,
        needsRefund: false,
      },
    },
    { new: true }
  );
  if (direct) return "confirmed";

  // Anything else: claim the payment, and keep the state the order had at that
  // exact moment (not the copy we loaded earlier, which may be stale).
  const before = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: "paid" } },
    { $set: PAID_FIELDS(reference, now) },
    { new: false }
  );

  if (!before) {
    // Someone else already recorded it. Repair a half-finished confirmation.
    const current = await Order.findById(order._id).select(
      "orderStatus stockReleased needsRefund"
    );
    if (current?.orderStatus === "pending" && !current.stockReleased) {
      await Order.updateOne(
        { _id: order._id, orderStatus: "pending", paymentStatus: "paid" },
        { $set: { orderStatus: "confirmed", orderUpdateDate: now } }
      );
    }
    if (current?.needsRefund) await upsertRefundForOrder(order._id, "paid payment could not be fulfilled");
    return current?.needsRefund ? "refund" : "confirmed";
  }

  const plan = planPaidOrder(before);

  if (plan.action === "confirm") {
    await Order.updateOne(
      { _id: order._id },
      { $set: { orderStatus: "confirmed", orderUpdateDate: now, needsRefund: false } }
    );
    return "confirmed";
  }

  if (plan.action === "reserve_and_confirm") {
    if (await reserveOrderStock(before)) {
      await Order.updateOne(
        { _id: order._id },
        {
          $set: {
            orderStatus: "confirmed",
            stockReleased: false,
            needsRefund: false,
            orderUpdateDate: now,
          },
          $unset: { cancelReason: "" },
        }
      );
      return "confirmed";
    }
    const current = await Order.findById(order._id);
    if (current?.paymentStatus === "paid" && current.orderStatus === "confirmed" && !current.stockReleased) {
      return "confirmed";
    }
    await markOrderNeedsRefund(order._id, {
      status: "cancelled",
      cancelReason: "out_of_stock",
      reason: "paid payment could not be fulfilled because stock was unavailable",
    });
    logger.error(
      `Chapa payment ${reference} (order ${order._id}) is paid but stock could not be re-reserved. Refund required.`
    );
    return "refund";
  }

  if (plan.action === "refund") {
    await markOrderNeedsRefund(order._id, {
      reason: before.cancelReason || `order ${before.orderStatus} after payment`,
    });
    logger.error(
      `Chapa payment ${reference} (order ${order._id}) is paid but the order was ${before.orderStatus}. Refund required.`
    );
    return "refund";
  }

  return "confirmed"; // keep: the order already moved on
};

export const verifyChapaPayment = async (reference) => {
  if (!process.env.CHAPA_SECRET_KEY) throw new Error("Payment provider is not configured");
  const response = await axios.get(
    `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` } }
  );
  const data = response.data;
  if (data.status !== "success" || data.data?.status !== "success") {
    return { ok: false, status: 400, message: "Payment not successful" };
  }

  const orders = await Order.find({ tx_ref: reference });
  if (!orders.length) return { ok: false, status: 404, message: "Order not found" };

  const totalCents = sumToCents(orders.map((order) => order.totalAmount));
  if (!isAmountSufficient(data.data.amount, totalCents)) {
    return { ok: false, status: 400, message: "Paid amount does not match the order total" };
  }
  if (String(data.data.currency || "").toUpperCase() !== "ETB") {
    return { ok: false, status: 400, message: "Payment currency must be ETB" };
  }

  const now = new Date();
  const refundOrderIds = [];
  const confirmedOrders = [];
  for (const order of orders) {
    const outcome = await settlePaidOrder(order, reference, now);
    if (outcome === "refund") refundOrderIds.push(order._id);
    else confirmedOrders.push(order);
  }

  // The cart is only emptied once the money is really in.
  try {
    const userIds = [...new Set(confirmedOrders.map((order) => String(order.userId)))];
    const cartIds = confirmedOrders.map((order) => order.cartId).filter(Boolean);
    if (cartIds.length) {
      await Cart.deleteMany({ _id: { $in: cartIds }, userId: { $in: userIds } });
      await BulkCart.deleteMany({ _id: { $in: cartIds }, userId: { $in: userIds } });
    }
  } catch (error) {
    logger.error("Could not clear the cart after payment:", error.message);
  }

  return {
    ok: true,
    orderIds: orders.map((order) => order._id),
    refundOrderIds,
    paidAmount: fromCents(totalCents),
  };
};

router.post("/verify", validate({ body: z.object({ reference: z.string().min(1).max(200).optional(), orderId: objectIdSchema.optional(), latest: z.boolean().optional() }).passthrough().refine((body) => body.reference || body.orderId || body.latest === true, "Transaction reference or order ID is required") }), requireAuth, async (req, res) => {
  const { reference, orderId, latest } = req.body;
  if (!reference && !orderId && latest !== true) {
    return res.status(400).json({ success: false, message: "Missing transaction reference or order ID" });
  }
  if (reference !== undefined && typeof reference !== "string") {
    return res.status(400).json({ success: false, message: "Invalid transaction reference" });
  }
  if (!reference && !latest && !mongoose.isValidObjectId(orderId)) {
    return res.status(400).json({ success: false, message: "Invalid order ID" });
  }
  if (!process.env.CHAPA_SECRET_KEY) {
    return res.status(500).json({ success: false, message: "Payment provider is not configured" });
  }
  try {
    const lookup = reference
      ? null
      : latest === true
        ? await Order.findOne({
            userId: req.user.id,
            paymentMethod: "chapa",
            tx_ref: { $type: "string", $ne: "" },
          }).sort({ createdAt: -1 })
        : await Order.findById(String(orderId));
    const verificationReference = reference || lookup?.tx_ref;
    if (!verificationReference) {
      return res.status(404).json({ success: false, message: "Order or transaction reference not found" });
    }

    const orders = await Order.find({ tx_ref: verificationReference }).select("userId");
    if (!orders.length) return res.status(404).json({ success: false, message: "Order not found" });
    const isOwner = orders.every((order) => String(order.userId) === req.user.id);
    const isStaff = ["admin", "accountant"].includes(req.user.role);
    if (!isOwner && !isStaff) return res.status(403).json({ success: false, message: "You cannot verify this payment" });

    const result = await verifyChapaPayment(verificationReference);
    if (!result.ok) return res.status(result.status).json({ success: false, message: result.message });
    return res.json({
      success: true,
      message: result.refundOrderIds.length
        ? "Payment received, but some items could not be reserved. A refund will be processed."
        : "Payment verified and orders updated",
      orderIds: result.orderIds,
      orderId: result.orderIds[0],
      refundOrderIds: result.refundOrderIds,
    });
  } catch (error) {
    logger.error("Payment verification error:", error.response?.data || error.message);
    // Chapa answers 4xx when the payment does not exist or is not finished yet.
    if (error.response && error.response.status >= 400 && error.response.status < 500) {
      return res.status(400).json({ success: false, message: "This payment was not found or is not completed yet." });
    }
    return res.status(500).json({ success: false, message: "Server error verifying payment" });
  }
});

const signatureMatches = (provided, expected) => {
  const left = Buffer.from(String(provided));
  const right = Buffer.from(expected);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

// Chapa calls this when a payment finishes. We never trust the payload: we
// only read the reference and ask Chapa directly.
const confirmFromWebhook = async (reference, res) => {
  try {
    await verifyChapaPayment(reference);
    return res.sendStatus(200);
  } catch (error) {
    logger.error(
      `Chapa webhook verification error for ${reference}:`,
      error.response?.data || error.message
    );
    // 5xx makes Chapa retry later (network/database trouble). A 4xx from Chapa
    // (unknown reference) will never succeed, so acknowledge it.
    return res.sendStatus(isTransientError(error) ? 500 : 200);
  }
};

export const webhookRouter = express.Router();
webhookRouter.post("/", async (req, res) => {
  if (!Buffer.isBuffer(req.body)) return res.sendStatus(400);
  const secret = process.env.CHAPA_WEBHOOK_SECRET || process.env.CHAPA_SECRET_KEY;
  if (!secret) return res.sendStatus(500);

  let payload;
  try {
    payload = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.sendStatus(400);
  }

  const signatures = [req.get("x-chapa-signature"), req.get("chapa-signature")].filter(Boolean);
  const payloadDigest = crypto.createHmac("sha256", secret).update(req.body).digest("hex");
  const secretDigest = crypto.createHmac("sha256", secret).update(secret).digest("hex");
  if (
    !signatures.some(
      (signature) =>
        signatureMatches(signature, payloadDigest) || signatureMatches(signature, secretDigest)
    )
  ) {
    return res.sendStatus(401);
  }

  const reference =
    payload.tx_ref || payload.data?.tx_ref || payload.reference || payload.data?.reference;
  if (!reference || typeof reference !== "string") return res.sendStatus(200);
  return confirmFromWebhook(reference, res);
});

// Chapa's callback_url is a plain GET with ?trx_ref=...; it carries no
// signature, but it is harmless because we re-verify with Chapa.
webhookRouter.get("/", async (req, res) => {
  const reference = req.query.trx_ref || req.query.tx_ref;
  if (!reference || typeof reference !== "string") return res.sendStatus(200);
  return confirmFromWebhook(reference, res);
});

export default router;
