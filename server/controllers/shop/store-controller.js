import logger from "../../utils/logger.js";
import Store from "../../models/Store.js";

export const getAllStores = async (req, res) => {
  try {
    const stores = await Store.find();
    res.json({ stores });
  } catch (error) {
    logger.error("Get stores error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getStoreById = async (req, res) => {
  try {
    const store = await Store.findById(req.params.storeId);
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });
    res.json({ store });
  } catch (error) {
    logger.error("Get store error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
