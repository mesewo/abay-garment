import logger from "../../utils/logger.js";
import Product from "../../models/Product.js";

export const searchProducts = async (req, res) => {
  try {
    const { keyword } = req.params;
    if (!keyword || typeof keyword !== "string" || keyword.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Keyword is required and must be in string format",
      });
    }

    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regEx = new RegExp(escapedKeyword, "i");

    const createSearchQuery = {
      $or: [
        { title: regEx },
        { description: regEx },
        { category: regEx },
        { brand: regEx },
      ],
    };

    if (Product.schema.path("isActive")) createSearchQuery.isActive = true;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const [searchResults, total] = await Promise.all([
      Product.find(createSearchQuery).skip((page - 1) * limit).limit(limit),
      Product.countDocuments(createSearchQuery),
    ]);

    res.status(200).json({
      success: true,
      data: searchResults,
      page,
      limit,
      total,
    });
  } catch (error) {
    logger.info(error);
    res.status(500).json({
      success: false,
      message: "Error",
    });
  }
};

export default { searchProducts };
