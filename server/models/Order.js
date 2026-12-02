import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  title: String,
  image: String,
  price: Number,
  quantity: Number,
});

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  cartId: { type: mongoose.Schema.Types.ObjectId, ref: "Cart" },
  orderItems: [orderItemSchema],
  type: { type: String, enum: ["normal", "bulk"], default: "normal" },  
  tx_ref: { type: String },
  reservedStock: [{
    storeProductId: { type: mongoose.Schema.Types.ObjectId, ref: "StoreProduct" },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    quantity: Number,
  }],
  stockReleased: { type: Boolean, default: false },
  needsRefund: { type: Boolean, default: false },
  // Why the order was cancelled: "expired" | "superseded" (system) or the role that did it.
  cancelReason: { type: String },
  expiresAt: { type: Date },
  storekeeper: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  store: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Store",
  },
  isQRVerified: {
    type: Boolean,
    default: false,
  },

  addressInfo: {
    addressId: { type: mongoose.Schema.Types.ObjectId },
    address: String,
    city: String,
    pincode: String,
    phone: String,
    notes: String,
  },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  orderStatus: { type: String, enum: ["pending", "inProcess", "inShipping", "confirmed", "shipped", "delivered", "rejected", "cancelled", "completed", "approved"], default: "pending" },
  paymentMethod: { type: String },
  paymentStatus: { type: String, enum: ["pending", "paid", "failed", "unpaid", "refunded"], default: "pending" },
  totalAmount: Number,
  orderDate: Date,
  orderUpdateDate: Date,
  paymentId: String,
  payerId: String,
  paymentPaidAt: Date,
}, {
  timestamps: true,
});

// Expiry sweep and "cancel my earlier unpaid checkout" lookups.
orderSchema.index({ paymentMethod: 1, paymentStatus: 1, orderStatus: 1, expiresAt: 1 });
orderSchema.index({ userId: 1, paymentMethod: 1, paymentStatus: 1, orderStatus: 1 });
orderSchema.index({ userId: 1 });
orderSchema.index({ seller: 1 });
orderSchema.index({ store: 1 });
orderSchema.index({ tx_ref: 1 });
orderSchema.index({ paymentId: 1 });
orderSchema.index({ createdAt: -1 });

// Prevent OverwriteModelError in dev
const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
export default Order;
