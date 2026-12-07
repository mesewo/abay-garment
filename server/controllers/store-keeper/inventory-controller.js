import logger from "../../utils/logger.js";
import Product from "../../models/Product.js";
import InventoryLog from "../../models/InventoryLog.js";
import { getPagination } from "../../middleware/validate.js";

export const updateStock = async (req, res) => {
  try {
    // The route declares :productId, so read it from params (with a body
    // fallback for backwards compatibility).
    const productId = req.params.productId || req.body.productId;
    const { notes } = req.body;
    const quantity = Number(req.body.quantity);

    if (!productId || !Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({
        success: false,
        message: "A product id and a non-negative quantity are required.",
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const previousStock = product.totalStock;
    product.totalStock = quantity;
    await product.save();

    await InventoryLog.create({
      product: productId,
      changeType: "adjustment",
      quantity: quantity - previousStock,
      previousStock,
      newStock: quantity,
      performedBy: req.user.id,
      notes,
    });

    return res.status(200).json({ success: true, data: product });
  } catch (error) {
    logger.error("Update stock error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getInventory = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const clauses = [];
    if (req.query.filter === "low-stock") clauses.push({ totalStock: { $lte: 5 } });
    if (req.query.category && req.query.category !== "all") clauses.push({ category: req.query.category });
    if (req.query.timeRange && req.query.timeRange !== "all") {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const mondayOffset = (startOfToday.getDay() + 6) % 7;
      let start;
      let end;
      switch (req.query.timeRange) {
        case "today": start = startOfToday; end = new Date(startOfToday.getTime() + 86400000); break;
        case "yesterday": end = startOfToday; start = new Date(end.getTime() - 86400000); break;
        case "thisWeek": start = new Date(startOfToday.getTime() - mondayOffset * 86400000); end = new Date(start.getTime() + 7 * 86400000); break;
        case "lastWeek": end = new Date(startOfToday.getTime() - mondayOffset * 86400000); start = new Date(end.getTime() - 7 * 86400000); break;
        case "thisMonth": start = new Date(now.getFullYear(), now.getMonth(), 1); end = new Date(now.getFullYear(), now.getMonth() + 1, 1); break;
        case "lastMonth": start = new Date(now.getFullYear(), now.getMonth() - 1, 1); end = new Date(now.getFullYear(), now.getMonth(), 1); break;
        case "thisYear": start = new Date(now.getFullYear(), 0, 1); end = new Date(now.getFullYear() + 1, 0, 1); break;
      }
      if (start && end) clauses.push({ createdAt: { $gte: start, $lt: end } });
    }
    if (req.query.status === "inStock") clauses.push({ $expr: { $gt: ["$totalStock", "$lowStockThreshold"] } });
    if (req.query.status === "lowStock") clauses.push({ $expr: { $and: [{ $gt: ["$totalStock", 0] }, { $lte: ["$totalStock", "$lowStockThreshold"] }] } });
    if (req.query.status === "outOfStock") clauses.push({ totalStock: 0 });
    const query = clauses.length ? { $and: clauses } : {};
    const [products, total] = await Promise.all([
      Product.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Product.countDocuments(query),
    ]);
    return res.status(200).json({ success: true, data: products, page, limit, total });
  } catch (error) {
    logger.error("Get inventory error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getStoreInventory = async (req, res) => {
  try {
    const { filter } = req.query;
    const query = {};
    if (filter === "low-stock") {
      query.totalStock = { $lte: 5 };
    }
    const products = await Product.find(query);
    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    logger.error("Get store inventory error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export default {
  updateStock,
  getInventory,
  getStoreInventory,
};
