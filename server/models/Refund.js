import mongoose from "mongoose";

const refundSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
  txRef: { type: String, default: "" },
  amount: { type: Number, required: true, min: 0, validate: Number.isInteger },
  reason: { type: String, required: true },
  status: { type: String, enum: ["due", "refunded"], default: "due", required: true },
  refundedAt: Date,
  refundedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  providerReference: String,
  note: String,
}, { timestamps: true });

refundSchema.index({ order: 1 }, { unique: true });
refundSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Refund || mongoose.model("Refund", refundSchema);
