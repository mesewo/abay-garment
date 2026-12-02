import Order from "../../models/Order.js";
import User from "../../models/User.js";
// import Product from "../../models/Product.js";

// Sales trend for storekeeper
export const generateSalesTrendReport = async (req, res) => {
  try {
    const { start, end } = req.query;
    const match = {};
    if (start && end) {
      match.createdAt = {
        $gte: new Date(start),
        $lte: new Date(end)
      };
    }
    const salesTrend = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          totalSales: { $sum: "$totalAmount" },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    res.json(salesTrend);
  } catch (e) {
    res.status(500).json({ success: false, message: "Failed to generate sales trend report" });
  }
};

export const generateInventoryReport = async (req, res) => {
  try {
    const sellersWithProducts = await User.aggregate([
      { $match: { role: "seller" } },
      {
        $lookup: {
          from: "storeproducts",
          let: { sellerId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$seller", "$$sellerId"] } } },
            {
              $lookup: {
                from: "products",
                localField: "product",
                foreignField: "_id",
                as: "product",
              },
            },
            { $unwind: "$product" },
            {
              $project: {
                _id: "$product._id",
                title: "$product.title",
                totalStock: "$product.totalStock",
                lowStockThreshold: "$product.lowStockThreshold",
                image: "$product.image",
              },
            },
          ],
          as: "products",
        },
      },
      { $project: { _id: 1, userName: 1, email: 1, products: 1 } },
    ]);
    res.json(sellersWithProducts);
  } catch (e) {
    console.error("Inventory report error:", e);
    res.status(500).json({ success: false, message: "Failed to generate inventory report" });
  }
};
