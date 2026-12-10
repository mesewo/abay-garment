// models/Store.js
import mongoose from "mongoose";

const storeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  location: String,
  coordinates: {
    lat: Number,
    lng: Number,
  },
  description: String,
  image: String, // <-- this field
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  assignedSellers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
}, {
  timestamps: true,
});

export default mongoose.model("Store", storeSchema);
