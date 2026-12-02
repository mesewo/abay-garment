// server/models/Notification.js
import mongoose from "mongoose";
const notificationSchema = new mongoose.Schema({
  type: String,
  message: String,
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  forRole: String,
  seen: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});
notificationSchema.index({ forRole: 1, createdAt: -1 });
export default mongoose.model("Notification", notificationSchema);
