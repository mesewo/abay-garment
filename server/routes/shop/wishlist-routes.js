import express from "express";
import { validateObjectId } from "../../middleware/validate.js";
import {
  addWishlistProduct,
  getWishlist,
  removeWishlistProduct,
} from "../../controllers/shop/wishlist-controller.js";

const router = express.Router();

router.get("/", getWishlist);
router.post("/:productId", validateObjectId("productId"), addWishlistProduct);
router.delete("/:productId", validateObjectId("productId"), removeWishlistProduct);

export default router;
