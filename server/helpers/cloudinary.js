import logger from "../utils/logger.js";
import cloudinary from "cloudinary";
import multer from "multer";
import streamifier from "streamifier";
import dotenv from "dotenv";

dotenv.config();

cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = multer.memoryStorage();
const MIME_BY_FORMAT = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const detectImageFormat = (buffer) => {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpeg";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
};

const validateImageBuffer = (buffer, mimetype) => {
  const format = detectImageFormat(buffer);
  if (!format || MIME_BY_FORMAT[format] !== mimetype) {
    throw new Error("Only valid JPEG, PNG, and WebP images are allowed.");
  }
  return format;
};

export const imageUploadUtil = async (fileBufferOrArrayBuffer) => {
  try {
    const buffer = Buffer.isBuffer(fileBufferOrArrayBuffer)
      ? fileBufferOrArrayBuffer
      : Buffer.from(fileBufferOrArrayBuffer);
    if (!detectImageFormat(buffer)) throw new Error("Only valid JPEG, PNG, and WebP images are allowed.");

    return await new Promise((resolve, reject) => {
      const stream = cloudinary.v2.uploader.upload_stream(
        { resource_type: "image", folder: "abay-garment" },
        (error, result) => {
          if (result) resolve(result);
          else reject(error);
        }
      );
      streamifier.createReadStream(buffer).pipe(stream);
    });
  } catch (error) {
    logger.error("Error uploading image to Cloudinary:", error);
    throw new Error("Cloudinary upload failed");
  }
};

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (Object.values(MIME_BY_FORMAT).includes(file.mimetype)) return callback(null, true);
    return callback(new Error("Only JPEG, PNG, and WebP images are allowed."));
  },
});

export const uploadSingle = (fieldName) => (req, res, next) => {
  upload.single(fieldName)(req, res, (error) => {
    if (error) {
      const tooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
      return res.status(tooLarge ? 413 : 400).json({
        success: false,
        message: tooLarge ? "Uploaded file is too large." : error.message || "Invalid image upload.",
      });
    }
    if (req.file) {
      try {
        validateImageBuffer(req.file.buffer, req.file.mimetype);
      } catch (validationError) {
        return res.status(400).json({ success: false, message: validationError.message });
      }
    }
    return next();
  });
};
