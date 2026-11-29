import Order from "../models/Order.js";
import Product from "../models/Product.js";
import StoreProduct from "../models/StoreProduct.js";
import { TERMINAL_STATUSES } from "./payment-rules.js";

/**
 * Gives an order's reserved stock back. Safe to call many times: the
 * `stockReleased` flag is claimed atomically so the stock returns exactly once.
 *
 * By default paid orders are skipped (a paid order keeps its stock). Pass
 * `includePaid: true` when a paid order is being cancelled or rejected.
 */
export const releaseOrderStock = async (order, { includePaid = false } = {}) => {
  const id = typeof order === "string" ? order : order?._id;
  if (!id) return false;

  const filter = { _id: id, stockReleased: { $ne: true } };
  if (!includePaid) filter.paymentStatus = { $ne: "paid" };

  const claimed = await Order.findOneAndUpdate(
    filter,
    { $set: { stockReleased: true } },
    { new: true }
  );
  if (!claimed) return false;

  for (const item of claimed.reservedStock || []) {
    await StoreProduct.updateOne(
      { _id: item.storeProductId },
      { $inc: { quantity: item.quantity } }
    );
    await Product.updateOne(
      { _id: item.productId },
      { $inc: { soldCount: -item.quantity } }
    );
  }
  return true;
};

/**
 * Takes the stock of an order again (used when a payment arrives after the
 * order was cancelled by the expiry sweep). All or nothing.
 */
export const reserveOrderStock = async (order) => {
  const taken = [];
  for (const item of order.reservedStock || []) {
    const updated = await StoreProduct.updateOne(
      { _id: item.storeProductId, quantity: { $gte: item.quantity } },
      { $inc: { quantity: -item.quantity } }
    );
    if (!updated.modifiedCount) {
      for (const done of taken) {
        await StoreProduct.updateOne(
          { _id: done.storeProductId },
          { $inc: { quantity: done.quantity } }
        );
      }
      return false;
    }
    taken.push(item);
  }
  for (const item of taken) {
    await Product.updateOne({ _id: item.productId }, { $inc: { soldCount: item.quantity } });
  }
  return true;
};

const cancelUnpaidChapaOrder = async (id, reason, extraFilter = {}) => {
  const cancelled = await Order.findOneAndUpdate(
    {
      _id: id,
      paymentMethod: "chapa",
      paymentStatus: "pending",
      orderStatus: "pending",
      ...extraFilter,
    },
    { $set: { orderStatus: "cancelled", cancelReason: reason, orderUpdateDate: new Date() } },
    { new: true }
  );
  if (!cancelled) return false;
  await releaseOrderStock(cancelled);
  return true;
};

/** Cancels unpaid Chapa orders whose 30 minute window has passed. */
export const cancelExpiredChapaOrders = async () => {
  const expired = await Order.find({
    paymentMethod: "chapa",
    paymentStatus: "pending",
    orderStatus: "pending",
    expiresAt: { $lte: new Date() },
  }).select("_id");

  for (const order of expired) {
    await cancelUnpaidChapaOrder(order._id, "expired", { expiresAt: { $lte: new Date() } });
  }
};

/**
 * A buyer starting a new checkout abandons their earlier unpaid ones, so the
 * old reservations do not block the items they are about to buy again.
 */
export const cancelUnpaidChapaOrdersForUser = async (userId, reason = "superseded") => {
  const open = await Order.find({
    userId,
    paymentMethod: "chapa",
    paymentStatus: "pending",
    orderStatus: "pending",
  }).select("_id");

  for (const order of open) {
    await cancelUnpaidChapaOrder(order._id, reason);
  }
};

/**
 * Cancels or rejects an order on behalf of staff. The status change is atomic
 * and only happens once. Stock always goes back, and a paid order is flagged
 * so the money can be refunded.
 */
export const closeOrder = async (orderId, { status, reason }) => {
  const before = await Order.findOneAndUpdate(
    { _id: orderId, orderStatus: { $nin: TERMINAL_STATUSES } },
    { $set: { orderStatus: status, cancelReason: reason, orderUpdateDate: new Date() } },
    { new: false }
  );
  if (!before) return { ok: false };

  const paid = before.paymentStatus === "paid";
  if (paid) await Order.updateOne({ _id: orderId }, { $set: { needsRefund: true } });
  await releaseOrderStock(before, { includePaid: true });

  const order = await Order.findById(orderId);
  return { ok: true, order, needsRefund: paid };
};
