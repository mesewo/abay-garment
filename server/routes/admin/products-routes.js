import express from "express";
import {
  handleImageUpload,
  addProduct,
  editProduct,
  fetchAllProducts,
  deleteProduct,
} from "../../controllers/admin/products-controller.js";
import { uploadSingle } from "../../helpers/cloudinary.js";
import { validateObjectId, validate, paginationQuerySchema } from "../../middleware/validate.js";

const router = express.Router();

router.post("/upload-image", uploadSingle("my_file"), handleImageUpload);
router.post("/add", addProduct);
router.put("/edit/:id", validateObjectId("id"), editProduct);
router.delete("/delete/:id", validateObjectId("id"), deleteProduct);
router.get("/get", validate({ query: paginationQuerySchema() }), fetchAllProducts);

export default router;
