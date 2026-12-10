import logger from "../../utils/logger.js";
import Product from "../../models/Product.js";
import Wishlist from "../../models/Wishlist.js";

const productFields = "title image price salePrice totalStock";

export const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user.id })
      .populate("products", productFields)
      .lean();
    return res.json({ success: true, products: wishlist?.products?.filter(Boolean) || [] });
  } catch (error) {
    logger.error("Get wishlist error:", error);
    return res.status(500).json({ success: false, message: "Could not load wishlist." });
  }
};

export const addWishlistProduct = async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.productId, isActive: { $ne: false } }).select("_id");
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    const updateWishlist = () =>
      Wishlist.findOneAndUpdate(
        { user: req.user.id },
        { $addToSet: { products: product._id } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).populate("products", productFields);
    let wishlist;
    try {
      wishlist = await updateWishlist();
    } catch (error) {
      if (error.code !== 11000) throw error;
      wishlist = await updateWishlist();
    }
    return res.json({ success: true, products: wishlist.products.filter(Boolean) });
  } catch (error) {
    logger.error("Add wishlist product error:", error);
    return res.status(500).json({ success: false, message: "Could not update wishlist." });
  }
};

export const removeWishlistProduct = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOneAndUpdate(
      { user: req.user.id },
      { $pull: { products: req.params.productId } },
      { new: true }
    ).populate("products", productFields);
    return res.json({ success: true, products: wishlist?.products?.filter(Boolean) || [] });
  } catch (error) {
    logger.error("Remove wishlist product error:", error);
    return res.status(500).json({ success: false, message: "Could not update wishlist." });
  }
};
