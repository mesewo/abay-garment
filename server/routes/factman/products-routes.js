import express from 'express';
import {
  handleImageUpload,
  addProduct,
  editProduct,
  fetchAllProducts,
  deleteProduct,
  getProductWithFeedbacks,
} from '../../controllers/factman/products-controller.js';
import { uploadSingle } from '../../helpers/cloudinary.js';
import { validateObjectId, validate, paginationQuerySchema } from '../../middleware/validate.js';

const router = express.Router();

router.post('/upload-image', uploadSingle('my_file'), handleImageUpload);
router.post('/add', addProduct);
router.put('/edit/:id', validateObjectId('id'), editProduct);
router.delete('/delete/:id', validateObjectId('id'), deleteProduct);
router.get('/get', validate({ query: paginationQuerySchema() }), fetchAllProducts);
router.get('/:id/details', validateObjectId('id'), getProductWithFeedbacks);

export default router;
