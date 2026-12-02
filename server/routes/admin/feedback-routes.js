import express from "express";
import { validateObjectId } from "../../middleware/validate.js";
import {
  getAllFeedback,
  updateFeedbackStatus,
  getFeedbackDetails,
} from "../../controllers/admin/feedback-controller.js";

const router = express.Router();

// Route to get all feedback
router.get("/", getAllFeedback);
router.get("/:id", validateObjectId("id"), getFeedbackDetails);
// Route to update feedback status
router.put("/update/:id", validateObjectId("id"), updateFeedbackStatus);

export default router;
