import logger from "../../utils/logger.js";
import Feedback from "../../models/Feedback.js";
import { recalculateAverageReview } from "../../helpers/recalculate-average-review.js";

// Get details of a specific feedback
export const getFeedbackDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const feedback = await Feedback.findById(id)
      .populate("user", "userName email")
      .populate("product", "title");

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: "Feedback not found",
      });
    }

    res.status(200).json({
      success: true,
      data: feedback,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Existing exports
export const getAllFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find({})
      .populate("user", "userName email")
      .populate("product", "title");

    res.status(200).json({ success: true, data: feedback });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const updateFeedbackStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Only allow valid statuses
    if (!["approved", "pending", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
      });
    }

    const feedback = await Feedback.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: "Feedback not found",
      });
    }

    if (feedback.product) await recalculateAverageReview(feedback.product);

    res.status(200).json({
      success: true,
      message: "Feedback status updated",
      data: feedback,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
