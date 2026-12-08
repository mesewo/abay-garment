import Refund from "../models/Refund.js";
import Order from "../models/Order.js";

export const upsertRefundForOrder = async (orderLike, reason) => {
  const order = typeof orderLike === "string"
    ? await Order.findById(orderLike)
    : orderLike;
  if (!order) return null;

  return Refund.findOneAndUpdate(
    { order: order._id },
    {
      $setOnInsert: {
        order: order._id,
        txRef: order.tx_ref || order.paymentId || "",
        amount: Math.round(Number(order.totalAmount || 0) * 100),
        reason,
        status: "due",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
};
