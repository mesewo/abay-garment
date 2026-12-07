import logger from "../../utils/logger.js";
import Product from "../../models/Product.js";
import StoreProduct from "../../models/StoreProduct.js";
import Store from "../../models/Store.js";
import mongoose from "mongoose";

export const getSellerProducts = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const products = await Product.find({ seller: req.user.id });
    res.status(200).json({ success: true, data: products });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getFactoryProducts = async (req, res) => {
  try {
    const products = await Product.find({ isActive: true });
    return res.status(200).json({ success: true, data: products });
  } catch (error) {
    logger.error(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const addSellerProduct = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const { storeId, quantity } = req.body;
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
      return res.status(400).json({ success: false, message: "A valid storeId is required" });
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ success: false, message: "storeId and quantity are required" });
    }
    const store = await Store.findById(storeId);
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });
    if (!store.assignedSellers.some((sellerId) => String(sellerId) === String(req.user.id))) {
      return res.status(403).json({ success: false, message: "Seller is not assigned to this store" });
    }

    const editableFields = ["title", "description", "image", "category", "brand", "price", "salePrice"];
    const productData = Object.fromEntries(
      editableFields.filter((field) => Object.hasOwn(req.body, field)).map((field) => [field, req.body[field]])
    );
    const product = new Product({ ...productData, seller: req.user.id, totalStock: 0 });
    await product.save();
    try {
      await StoreProduct.create({
        product: product._id,
        store: storeId,
        seller: req.user.id,
        quantity,
      });
    } catch (error) {
      await Product.deleteOne({ _id: product._id });
      throw error;
    }

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getUnsoldProducts = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const products = await Product.find({
      seller: req.user.id,
      soldCount: 0,
    });

    res.status(200).json({ success: true, data: products });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getApprovedSellerProducts = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    // Find all StoreProduct docs for this seller, and populate product
    const storeProducts = await StoreProduct.find({ seller: req.user.id })
      .populate("product");
    // Extract product info and add stock from StoreProduct
    const products = storeProducts
      .filter(sp => sp.product)
      .map(sp => ({
        ...sp.product.toObject(),
        totalStock: sp.quantity, // Use store stock
      }));
    res.status(200).json({ success: true, data: products });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

