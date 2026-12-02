import express from "express";
import { validateObjectId } from "../../middleware/validate.js";
import {
  getAllFeedback,
  updateFeedbackStatus,
  getFeedbackDetails,
} from "../../controllers/factman/feedback-controller.js";

const router = express.Router();

// Route to get all feedback
router.get("/", getAllFeedback);
router.get("/:id", validateObjectId("id"), getFeedbackDetails);
// Route to update feedback status
router.patch("/:id/status", validateObjectId("id"), updateFeedbackStatus);

export default router;
