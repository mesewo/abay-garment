import User from "../../models/User.js";
import Store from "../../models/Store.js";

export const getSellerStore = async (req, res) => {
  try {
    const seller = await User.findById(req.user.id).populate("store");
    const store = seller?.store || await Store.findOne({
      assignedSellers: req.user.id,
    });
    if (!store) {
      return res.status(404).json({ success: false, message: "No store assigned to this seller" });
    }
    res.json({ success: true, store });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};