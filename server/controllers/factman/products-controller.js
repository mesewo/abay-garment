import logger from "../../utils/logger.js";
import { imageUploadUtil } from '../../helpers/cloudinary.js';
import Product from '../../models/Product.js';
import Feedback from '../../models/Feedback.js';
import { getPagination } from '../../middleware/validate.js';

// Centralized error handling function
const handleError = (res, error, message = 'An error occurred') => {
  logger.error(error);
  res.status(500).json({
    success: false,
    message,
  });
};

const handleProductWriteError = (res, error, message) => {
  if (error?.name === "ValidationError" || error?.name === "CastError") {
    return res.status(400).json({ success: false, message: error.message });
  }
  return handleError(res, error, message);
};

const isNonNegativeNumber = (value) =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  Number.isFinite(Number(value)) &&
  Number(value) >= 0;

// Handle image upload to Cloudinary
const handleImageUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    // Directly upload the buffer to Cloudinary instead of converting to base64
    const result = await imageUploadUtil(req.file.buffer);
    res.status(200).json({
      success: true,
      result,
    });
  } catch (error) {
    handleError(res, error, 'Image upload failed');
  }
};

// Add a new product
const addProduct = async (req, res) => {
  try {
    const {
      image,
      title,
      description,
      category,
      brand,
      price,
      salePrice,
      totalStock,
      averageReview,
    } = req.body;

    // Validation: Check if essential fields are provided
    if (!image || !title || !description || !category || !brand || price === undefined || totalStock === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    if (!isNonNegativeNumber(price) || !isNonNegativeNumber(totalStock)) {
      return res.status(400).json({
        success: false,
        message: "Price and total stock must be zero or greater.",
      });
    }

    const hasSalePrice = salePrice !== undefined && salePrice !== null && salePrice !== "";
    if (hasSalePrice && !isNonNegativeNumber(salePrice)) {
      return res.status(400).json({
        success: false,
        message: "Sale price must be zero or greater.",
      });
    }
    if (hasSalePrice && Number(salePrice) >= Number(price)) {
      return res.status(400).json({
        success: false,
        message: "Sale price must be less than the regular price.",
      });
    }

    const newlyCreatedProduct = new Product({
      image,
      title,
      description,
      category,
      brand,
      price: Number(price),
      salePrice: hasSalePrice ? Number(salePrice) : undefined,
      totalStock: Number(totalStock),
      averageReview,
    });

    await newlyCreatedProduct.save();
    res.status(201).json({
      success: true,
      data: newlyCreatedProduct,
    });
  } catch (error) {
    handleProductWriteError(res, error, 'Error adding product');
  }
};

// Fetch all products
const fetchAllProducts = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [listOfProducts, total] = await Promise.all([
      Product.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Product.countDocuments({}),
    ]);
    res.status(200).json({
      success: true,
      data: listOfProducts,
      page,
      limit,
      total,
    });
  } catch (error) {
    handleError(res, error, 'Error fetching products');
  }
};

// Edit a product
const editProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      image,
      title,
      description,
      category,
      brand,
      price,
      salePrice,
      totalStock,
      averageReview,
    } = req.body;

    const findProduct = await Product.findById(id);
    if (!findProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const nextPrice = price === undefined ? findProduct.price : price;
    const nextSalePrice = salePrice === undefined
      ? findProduct.salePrice
      : salePrice === "" || salePrice === null
        ? undefined
        : salePrice;
    const nextTotalStock = totalStock === undefined
      ? findProduct.totalStock
      : totalStock;

    if (!isNonNegativeNumber(nextPrice) || !isNonNegativeNumber(nextTotalStock)) {
      return res.status(400).json({
        success: false,
        message: "Price and total stock must be zero or greater.",
      });
    }
    if (nextSalePrice !== undefined && !isNonNegativeNumber(nextSalePrice)) {
      return res.status(400).json({
        success: false,
        message: "Sale price must be zero or greater.",
      });
    }
    if (
      nextSalePrice !== undefined &&
      Number(nextSalePrice) >= Number(nextPrice)
    ) {
      return res.status(400).json({
        success: false,
        message: "Sale price must be less than the regular price.",
      });
    }

    // Update product fields
    findProduct.title = title || findProduct.title;
    findProduct.description = description || findProduct.description;
    findProduct.category = category || findProduct.category;
    findProduct.brand = brand || findProduct.brand;
    findProduct.price = Number(nextPrice);
    findProduct.salePrice = nextSalePrice === undefined
      ? undefined
      : Number(nextSalePrice);
    findProduct.totalStock = Number(nextTotalStock);
    findProduct.image = image || findProduct.image;
    findProduct.averageReview = averageReview || findProduct.averageReview;
    
    await findProduct.save();
    res.status(200).json({
      success: true,
      data: findProduct,
    });
  } catch (error) {
    handleProductWriteError(res, error, 'Error editing product');
  }
};

const getProductWithFeedbacks = async (req, res) => {
    try {
      const { id } = req.params;
      const product = await Product.findById(id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      const feedbacks = await Feedback.find({ productId: id });
      res.status(200).json({
        success: true,
        data: {
          ...product.toObject(),
          feedbacks,
        },
      });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Error fetching product details' });
    }
  };

// Delete a product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    handleError(res, error, 'Error deleting product');
  }
};

export {
  handleImageUpload,
  addProduct,
  fetchAllProducts,
  editProduct,
  deleteProduct,
  getProductWithFeedbacks,
};
