import logger from "../../utils/logger.js";
import Product from "../../models/Product.js";
import StoreProduct from "../../models/StoreProduct.js";
import mongoose from "mongoose";
import { getPagination } from "../../middleware/validate.js";

export const getFilteredProducts = async (req, res) => {
  try {
    const { category = [], brand = [], sortBy = "price-lowtohigh" } = req.query;

    let filters = {};
    if (Product.schema.path("isActive")) filters.isActive = true;
    if (req.query.sellerId) {
      filters.seller = req.query.sellerId;
    }

    if (category.length) {
      filters.category = { $in: category.split(",") };
    }

    if (brand.length) {
      filters.brand = { $in: brand.split(",") };
    }

    let sort = {};

    switch (sortBy) {
      case "price-lowtohigh":
        sort.price = 1;
        break;
      case "price-hightolow":
        sort.price = -1;
        break;
      case "title-atoz":
        sort.title = 1;
        break;
      case "title-ztoa":
        sort.title = -1;
        break;
      default:
        sort.price = 1;
        break;
    }
    
    const { page, limit, skip } = getPagination(req.query);
    const [products, total] = await Promise.all([
      Product.find(filters).sort(sort).skip(skip).limit(limit).lean(),
      Product.countDocuments(filters),
    ]);

    // Attach real store stock so lists without a store context can show
    // "in N stores" instead of the factory-wide totalStock.
    const stockRows = products.length
      ? await StoreProduct.aggregate([
          { $match: { product: { $in: products.map((p) => p._id) }, quantity: { $gt: 0 } } },
          { $group: { _id: "$product", storeStock: { $sum: "$quantity" }, storeCount: { $sum: 1 } } },
        ])
      : [];
    const stockByProduct = new Map(stockRows.map((r) => [String(r._id), r]));
    const data = products.map((p) => {
      const row = stockByProduct.get(String(p._id));
      return { ...p, storeStock: row?.storeStock || 0, storeCount: row?.storeCount || 0 };
    });

    res.status(200).json({
      success: true,
      data,
      page,
      limit,
      total,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: "Some error occurred",
    });
  }
};

export const getStoreProductStock = async (req, res) => {
  try {
    const { productId, storeId } = req.params;
    if (!productId || !storeId) {
      return res.status(400).json({ success: false, message: "Product ID and Store ID are required" });
    }
    const storeProduct = await StoreProduct.findOne({ product: productId, store: storeId });
    if (!storeProduct) {
      return res.status(404).json({ success: false, message: "Store product not found" });
    }
    res.status(200).json({ success: true, quantity: storeProduct.quantity });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getProductDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product id",
      });
    }
    const product = await Product.findById(id).lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found!",
      });
    }

    const rows = await StoreProduct.find({ product: id, quantity: { $gt: 0 } })
      .populate("store", "name location")
      .lean();
    const availability = rows
      .filter((r) => r.store)
      .map((r) => ({
        storeId: String(r.store._id),
        storeName: r.store.name,
        location: r.store.location || "",
        quantity: r.quantity,
      }))
      .sort((a, b) => b.quantity - a.quantity);

    res.status(200).json({
      success: true,
      data: { ...product, availability },
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: "Some error occurred",
    });
  }
};

// Add this to products-controller.js


export const getPublicStoreProducts = async (req, res) => {
  try {
    const { storeId } = req.params;
    if (!storeId) {
      return res.status(400).json({ success: false, message: "Store ID is required" });
    }
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
      return res.status(400).json({ success: false, message: "Invalid store ID" });
    }

    const { page, limit, skip } = getPagination(req.query);
    const match = { store: new mongoose.Types.ObjectId(storeId) };
    const category = req.query.category
      ? String(req.query.category).split(",").filter(Boolean)
      : [];
    const keyword = typeof req.query.keyword === "string" ? req.query.keyword.trim() : "";
    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const productMatch = {};
    if (Product.schema.path("isActive")) productMatch["product.isActive"] = true;
    if (category.length) productMatch["product.category"] = { $in: category };
    if (escapedKeyword) productMatch["product.title"] = { $regex: escapedKeyword, $options: "i" };

    const [result] = await StoreProduct.aggregate([
      { $match: match },
      {
        $lookup: {
          from: "products",
          localField: "product",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      ...(Object.keys(productMatch).length ? [{ $match: productMatch }] : []),
      {
        $facet: {
          data: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: "stores",
                localField: "store",
                foreignField: "_id",
                as: "storeInfo",
              },
            },
            { $unwind: { path: "$storeInfo", preserveNullAndEmptyArrays: true } },
            {
              $replaceRoot: {
                newRoot: {
                  $mergeObjects: [
                    "$product",
                    {
                      storeId: { $ifNull: ["$storeInfo._id", null] },
                      storeName: { $ifNull: ["$storeInfo.name", null] },
                      totalStock: "$quantity",
                    },
                  ],
                },
              },
            },
          ],
          total: [{ $count: "value" }],
        },
      },
    ]);
    const products = result?.data || [];
    const total = result?.total?.[0]?.value || 0;

    res.status(200).json({ success: true, data: products, page, limit, total });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


export default { getFilteredProducts, getStoreProductStock, getProductDetails, getPublicStoreProducts };
