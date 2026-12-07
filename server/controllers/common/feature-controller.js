import logger from "../../utils/logger.js";
import Feature from "../../models/Feature.js";

export const addFeatureImage = async (req, res) => {
  try {
    const { image } = req.body;

    logger.info(image, "image");

    const featureImages = new Feature({
      image,
    });

    await featureImages.save();

    res.status(201).json({
      success: true,
      data: featureImages,
    });
  } catch (e) {
    logger.info(e);
    res.status(500).json({
      success: false,
      message: "Some error occurred!",
    });
  }
};

export const getFeatureImages = async (req, res) => {
  try {
    const images = await Feature.find({});

    res.status(200).json({
      success: true,
      data: images,
    });
  } catch (e) {
    logger.info(e);
    res.status(500).json({
      success: false,
      message: "Some error occurred!",
    });
  }
};

export const deleteFeatureImage = async (req, res) => {
  try {
    await Feature.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true });
  } catch (e) {
    logger.info(e);
    res.status(500).json({ success: false, message: "Failed to delete" });
  }
};

export default { addFeatureImage, getFeatureImages, deleteFeatureImage };