import Order from "../models/Order.js";
import { CLOSING_STATUSES, checkStatusChange } from "./payment-rules.js";
import { closeOrder } from "./order-stock.js";

/**
 * One place that applies a staff status change (seller, admin, factory
 * manager). Returns { ok: true, order } or { ok: false, status, message }.
 */
export const changeOrderStatus = async (order, nextStatus, actorRole) => {
  const check = checkStatusChange(order, nextStatus);
  if (!check.ok) return check;
  if (check.noop) return { ok: true, order };

  if (CLOSING_STATUSES.includes(nextStatus)) {
    const closed = await closeOrder(order._id, { status: nextStatus, reason: actorRole });
    if (!closed.ok) {
      return { ok: false, status: 409, message: "This order was already closed." };
    }
    return { ok: true, order: closed.order, needsRefund: closed.needsRefund };
  }

  // Compare-and-set so two people updating at once cannot overwrite each other.
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, orderStatus: order.orderStatus },
    { $set: { orderStatus: nextStatus, orderUpdateDate: new Date() } },
    { new: true }
  );
  if (!updated) {
    return {
      ok: false,
      status: 409,
      message: "The order changed while you were updating it. Please refresh and try again.",
    };
  }
  return { ok: true, order: updated };
};
