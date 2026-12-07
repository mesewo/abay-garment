import logger from "../../utils/logger.js";
import express from "express";
import ProductRequest from "../../models/ProductRequest.js";
import { validateObjectId } from "../../middleware/validate.js";

const router = express.Router();

router.delete("/requests/:id", validateObjectId("id"), async (req, res) => {
  try {
    const request = await ProductRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }
    if (String(request.seller) !== req.user.id && String(request.requestedBy) !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: "This request does not belong to you" });
    }
    if (request.status !== "pending") {
      return res
        .status(400)
        .json({ success: false, message: "Only pending requests can be deleted" });
    }
    await request.deleteOne();
    return res.json({ success: true, message: "Request deleted" });
  } catch (err) {
    logger.error("Delete request error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
