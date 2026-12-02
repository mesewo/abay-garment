import express from "express";
import { validateObjectId } from "../../middleware/validate.js";
import {
  addFeatureImage,
  getFeatureImages,
  deleteFeatureImage,
} from "../../controllers/factman/features-controller.js";

const router = express.Router();

router.post("/add", addFeatureImage);
router.get("/get", getFeatureImages);
router.delete("/delete/:id", validateObjectId("id"), deleteFeatureImage);

export default router;
