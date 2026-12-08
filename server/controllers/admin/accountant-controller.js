import logger from "../../utils/logger.js";
import Order from "../../models/Order.js";
import ProductRequest from "../../models/ProductRequest.js";
import Refund from "../../models/Refund.js";
import { getPagination } from "../../middleware/validate.js";
import mongoose from "mongoose";

// Paid orders are the source of truth for the accountant's ledger.
export const getAllTransactions = async (req, res) => {
  try {
    const orders = await Order.find({ paymentStatus: "paid" })
      .populate("userId", "userName email")
      .populate("seller", "userName email")
      .populate("store", "name")
      .sort({ paymentPaidAt: -1, createdAt: -1 });

    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    logger.error("Accountant transactions error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch transactions",
    });
  }
};

// Stock requests that are still waiting for a storekeeper decision.
export const getAllRequests = async (req, res) => {
  try {
    const requests = await ProductRequest.find({ status: "pending" })
      .populate("product", "title image price")
      .populate("requestedBy", "userName email")
      .populate("seller", "userName email")
      .populate("store", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, data: requests });
  } catch (error) {
    logger.error("Accountant requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch requests",
    });
  }
};

export const getAccountantStats = async (req, res) => {
  try {
    // Money that must go back to the buyer is not revenue.
    const [totalTransactions, pendingRequests, pendingPayments, refundsDue, revenue] =
      await Promise.all([
        Order.countDocuments({ paymentStatus: "paid", needsRefund: { $ne: true }, orderStatus: { $nin: ["cancelled", "rejected"] } }),
        ProductRequest.countDocuments({ status: "pending" }),
        // Cancelled/expired orders are not "awaiting payment" any more.
        Order.countDocuments({ paymentStatus: "pending", orderStatus: "pending" }),
        Refund.countDocuments({ status: "due" }),
        Order.aggregate([
          { $match: { paymentStatus: { $in: ["paid", "refunded"] } } },
          { $group: { _id: null, total: { $sum: "$totalAmount" } } },
        ]),
      ]);
    const refunds = await Refund.aggregate([
      { $group: { _id: null, totalCents: { $sum: "$amount" } } },
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalTransactions,
        totalRequests: pendingRequests,
        pendingPayments,
        refundsDue,
        totalRevenue: Math.max(0, (revenue[0]?.total || 0) - (refunds[0]?.totalCents || 0) / 100),
      },
    });
  } catch (error) {
    logger.error("Accountant stats error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch stats" });
  }
};

export const getAccountantRefunds = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const status = req.query.status || "due";
    const [data, total] = await Promise.all([
      Refund.find({ status }).populate("order", "userId seller store orderStatus paymentStatus totalAmount").populate("refundedBy", "userName email").sort({ createdAt: -1 }).skip(skip).limit(limit),
      Refund.countDocuments({ status }),
    ]);
    return res.status(200).json({ success: true, data, page, limit, total });
  } catch (error) {
    logger.error("Accountant refunds error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch refunds" });
  }
};

export const completeAccountantRefund = async (req, res) => {
  const session = await mongoose.startSession();
  let refund;
  try {
    await session.withTransaction(async () => {
      refund = await Refund.findOneAndUpdate(
        { _id: req.params.id, status: "due" },
        { $set: { status: "refunded", refundedAt: new Date(), refundedBy: req.user.id, providerReference: req.body.providerReference, note: req.body.note || "" } },
        { new: true, runValidators: true, session }
      );
      if (!refund) return;
      await Order.updateOne(
        { _id: refund.order },
        { $set: { needsRefund: false, paymentStatus: "refunded" } },
        { session }
      );
    });
    if (!refund) return res.status(409).json({ success: false, message: "Refund is already completed or not found." });
    return res.status(200).json({ success: true, data: refund });
  } catch (error) {
    logger.error("Complete accountant refund error:", error);
    return res.status(500).json({ success: false, message: "Could not complete refund" });
  } finally {
    await session.endSession();
  }
};

export default {
  getAllTransactions,
  getAllRequests,
  getAccountantStats,
  getAccountantRefunds,
  completeAccountantRefund,
};
