import Feedback from "../models/Feedback.js";
import Product from "../models/Product.js";

export const recalculateAverageReview = async (productId) => {
  const approved = await Feedback.find({ product: productId, status: "approved" }).select("rating").lean();
  const averageReview = approved.length
    ? approved.reduce((sum, feedback) => sum + Number(feedback.rating || 0), 0) / approved.length
    : 0;
  await Product.findByIdAndUpdate(productId, { averageReview }, { runValidators: true });
};
