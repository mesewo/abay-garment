import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import StoreProduct from "../models/StoreProduct.js";
import { TERMINAL_STATUSES } from "./payment-rules.js";
import { upsertRefundForOrder } from "./refunds.js";

const restoreStockInSession = async (order, session) => {
  for (const item of order.reservedStock || []) {
    await StoreProduct.updateOne(
      { _id: item.storeProductId },
      { $inc: { quantity: item.quantity } },
      { session }
    );
    await Product.updateOne(
      { _id: item.productId },
      { $inc: { soldCount: -item.quantity } },
      { session }
    );
  }
  await Order.updateOne(
    { _id: order._id, stockReleased: { $ne: true } },
    { $set: { stockReleased: true } },
    { session }
  );
};

export const releaseOrderStock = async (orderLike, { includePaid = false, session: suppliedSession } = {}) => {
  const id = typeof orderLike === "string" ? orderLike : orderLike?._id;
  if (!id) return false;
  const session = suppliedSession || await mongoose.startSession();
  let released = false;
  try {
    await session.withTransaction(async () => {
      const filter = { _id: id, stockReleased: { $ne: true } };
      if (!includePaid) filter.paymentStatus = { $ne: "paid" };
      const order = await Order.findOne(filter).session(session);
      if (!order) return;
      await restoreStockInSession(order, session);
      released = true;
    });
    return released;
  } finally {
    if (!suppliedSession) await session.endSession();
  }
};

export const markOrderNeedsRefund = async (orderId, { reason, status, cancelReason } = {}) => {
  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      order = await Order.findById(orderId).session(session);
      if (!order) return;
      const set = { needsRefund: true, orderUpdateDate: new Date() };
      if (status) set.orderStatus = status;
      if (cancelReason) set.cancelReason = cancelReason;
      await Order.updateOne({ _id: orderId }, { $set: set }, { session });
      if (!order.stockReleased) await restoreStockInSession(order, session);
    });
  } finally {
    await session.endSession();
  }
  if (!order) return null;
  const current = await Order.findById(orderId);
  await upsertRefundForOrder(current, reason || cancelReason || "payment could not be fulfilled");
  return current;
};

class InsufficientStockError extends Error {}

export const reserveOrderStock = async (orderLike) => {
  const id = typeof orderLike === "string" ? orderLike : orderLike?._id;
  if (!id) return false;
  const session = await mongoose.startSession();
  let reserved = false;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: id, stockReleased: true, paymentStatus: "paid" }).session(session);
      if (!order) return;
      try {
        for (const item of order.reservedStock || []) {
          const updated = await StoreProduct.updateOne(
            { _id: item.storeProductId, quantity: { $gte: item.quantity } },
            { $inc: { quantity: -item.quantity } },
            { session }
          );
          if (!updated.modifiedCount) throw new InsufficientStockError();
        }
      } catch (error) {
        throw error;
      }
      for (const item of order.reservedStock || []) {
        await Product.updateOne({ _id: item.productId }, { $inc: { soldCount: item.quantity } }, { session });
      }
      await Order.updateOne(
        { _id: id, stockReleased: true, paymentStatus: "paid" },
        {
          $set: { orderStatus: "confirmed", stockReleased: false, needsRefund: false, orderUpdateDate: new Date() },
          $unset: { cancelReason: "" },
        },
        { session }
      );
      reserved = true;
    });
    return reserved;
  } catch (error) {
    if (error instanceof InsufficientStockError) return false;
    throw error;
  } finally {
    await session.endSession();
  }
};

const cancelUnpaidChapaOrder = async (id, reason, extraFilter = {}) => {
  const session = await mongoose.startSession();
  let cancelled = false;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOneAndUpdate(
        { _id: id, paymentMethod: "chapa", paymentStatus: "pending", orderStatus: "pending", ...extraFilter },
        { $set: { orderStatus: "cancelled", cancelReason: reason, orderUpdateDate: new Date() } },
        { new: true, session }
      );
      if (!order) return;
      if (!order.stockReleased) await restoreStockInSession(order, session);
      cancelled = true;
    });
    return cancelled;
  } finally {
    await session.endSession();
  }
};

/** Retries expired reservations and makes sure every refund-required order has a queue row. */
export const cancelExpiredChapaOrders = async () => {
  const expired = await Order.find({
    paymentMethod: "chapa", paymentStatus: "pending", orderStatus: "pending", expiresAt: { $lte: new Date() },
  }).select("_id");
  for (const order of expired) await cancelUnpaidChapaOrder(order._id, "expired", { expiresAt: { $lte: new Date() } });

  const latePayments = await Order.find({
    paymentStatus: "paid",
    orderStatus: "cancelled",
    stockReleased: true,
    needsRefund: { $ne: true },
    cancelReason: { $in: ["expired", "superseded"] },
  });
  for (const order of latePayments) {
    const reserved = await reserveOrderStock(order);
    if (!reserved) {
      const current = await Order.findById(order._id);
      if (current?.paymentStatus === "paid" && current.orderStatus === "cancelled" && current.stockReleased) {
        await markOrderNeedsRefund(order._id, {
          status: "cancelled",
          cancelReason: "out_of_stock",
          reason: "paid payment could not be fulfilled because stock was unavailable",
        });
      }
    }
  }

  const refunds = await Order.find({ needsRefund: true });
  for (const order of refunds) {
    if (!order.stockReleased) await releaseOrderStock(order, { includePaid: true });
    await upsertRefundForOrder(order, order.cancelReason || "payment could not be fulfilled");
  }
};

export const cancelUnpaidChapaOrdersForUser = async (userId, reason = "superseded") => {
  const open = await Order.find({ userId, paymentMethod: "chapa", paymentStatus: "pending", orderStatus: "pending" }).select("_id");
  for (const order of open) await cancelUnpaidChapaOrder(order._id, reason);
};

export const closeOrder = async (orderId, { status, reason }) => {
  const session = await mongoose.startSession();
  let before;
  try {
    await session.withTransaction(async () => {
      before = await Order.findOneAndUpdate(
        { _id: orderId, orderStatus: { $nin: TERMINAL_STATUSES } },
        { $set: { orderStatus: status, cancelReason: reason, orderUpdateDate: new Date() } },
        { new: false, session }
      );
      if (!before) return;
      if (before.paymentStatus === "paid") {
        await Order.updateOne({ _id: orderId }, { $set: { needsRefund: true } }, { session });
      }
      if (!before.stockReleased) await restoreStockInSession(before, session);
    });
  } finally {
    await session.endSession();
  }
  if (!before) return { ok: false };
  const order = await Order.findById(orderId);
  if (before.paymentStatus === "paid") await upsertRefundForOrder(order, reason);
  return { ok: true, order, needsRefund: before.paymentStatus === "paid" };
};
