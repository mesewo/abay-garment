import logger from "../../utils/logger.js";
// controllers/storeController.js
import mongoose from 'mongoose';
import Store from '../../models/Store.js';
import User from '../../models/User.js';
import { getPagination } from '../../middleware/validate.js';

const normalizeCoordinates = (coordinates) => {
  if (coordinates == null) return coordinates;
  const { lat, lng } = coordinates;
  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return { lat, lng };
};

const resolveAssignedSellers = async (assignedSellers, currentStoreId = null) => {
  if (
    !Array.isArray(assignedSellers) ||
    assignedSellers.some((id) => typeof id !== 'string' || !mongoose.isObjectIdOrHexString(id))
  ) {
    return { error: 'assignedSellers must be an array of valid user IDs.' };
  }

  const uniqueIds = [...new Set(assignedSellers.map((id) => id.toLowerCase()))];
  const sellers = await User.find({
    _id: { $in: uniqueIds },
    role: 'seller',
  }).select('_id');

  if (sellers.length !== uniqueIds.length) {
    return { error: 'Every assigned user must be an existing seller.' };
  }

  const alreadyAssigned = await User.find({
    _id: { $in: uniqueIds },
    role: "seller",
    store: { $exists: true, ...(currentStoreId ? { $ne: currentStoreId } : {}) },
  }).select("_id");
  if (alreadyAssigned.length) {
    return { error: "A seller is already assigned to a different store." };
  }

  return { sellerIds: sellers.map((seller) => seller._id) };
};

// Create a new store
export const createStore = async (req, res) => {
  const { name, location, description, assignedSellers, image, coordinates } = req.body;
  const normalizedCoordinates = normalizeCoordinates(coordinates);
  if (coordinates != null && !normalizedCoordinates) {
    return res.status(400).json({ success: false, message: 'Coordinates must contain valid latitude and longitude.' });
  }

  try {
    const sellerResult = await resolveAssignedSellers(assignedSellers);
    if (sellerResult.error) {
      return res.status(400).json({ success: false, message: sellerResult.error });
    }

    const store = new Store({
      name,
      location,
      ...(normalizedCoordinates ? { coordinates: normalizedCoordinates } : {}),
      description,
      image, // <-- add this line
      createdBy: req.user.id,
      assignedSellers: sellerResult.sellerIds,
    });

    await store.save();

    // Update each assigned seller's store field
    if (sellerResult.sellerIds.length > 0) {
      await User.updateMany(
        { _id: { $in: sellerResult.sellerIds }, role: 'seller' },
        { $set: { store: store._id } }
      );
    }

    res.status(201).json({ success: true, store });
  } catch (err) {
    logger.error("Error creating store:", err);
    res.status(500).json({ success: false, message: "Failed to create store" });
  }
};


// Update store sellers
export const updateStoreSellers = async (req, res) => {
  const { storeId } = req.params;
  const { assignedSellers } = req.body;

  try {
    const store = await Store.findById(storeId);
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });
    if (String(store.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const sellerResult = await resolveAssignedSellers(assignedSellers, store._id);
    if (sellerResult.error) {
      return res.status(400).json({ success: false, message: sellerResult.error });
    }

    // Find previous sellers
    const prevSellers = (store.assignedSellers || []).map(id => id.toString());

    // Update assigned sellers in store
    store.assignedSellers = sellerResult.sellerIds;
    await store.save();

    // Set store field for newly assigned sellers
    if (sellerResult.sellerIds.length > 0) {
      await User.updateMany(
        { _id: { $in: sellerResult.sellerIds }, role: 'seller' },
        { $set: { store: store._id } }
      );
    }

    // Remove store field from users no longer assigned
    const assignedSellerIds = sellerResult.sellerIds.map((id) => id.toString());
    const removedSellers = prevSellers.filter(id => !assignedSellerIds.includes(id));
    if (removedSellers.length > 0) {
      await User.updateMany(
        { _id: { $in: removedSellers }, store: store._id },
        { $unset: { store: "" } }
      );
    }

    res.json({ success: true, store });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error updating sellers" });
  }
};

// Get all stores
export const getStores = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = escapedSearch
      ? { $or: [{ name: { $regex: escapedSearch, $options: "i" } }, { location: { $regex: escapedSearch, $options: "i" } }] }
      : {};
    const [stores, total] = await Promise.all([
      Store.aggregate([
        { $match: match },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        { $lookup: {
          from: User.collection.name,
          let: { storeId: '$_id' },
          pipeline: [
            { $match: { $expr: { $and: [{ $eq: ['$store', '$$storeId'] }, { $eq: ['$role', 'seller'] }] } } },
            { $project: { userName: 1, email: 1 } },
          ],
          as: 'sellers',
        } },
      ]),
      Store.countDocuments(match),
    ]);
    res.status(200).json({ success: true, data: stores, page, limit, total });
  } catch (error) {
    logger.error("getStores error:", error);
    res.status(500).json({ success: false, message: 'Failed to fetch stores' });
  }
};

// Get a single store by ID
export const getStoreById = async (req, res) => {
  try {
    const storeId = req.params.id;
    const store = await Store.findById(storeId);

    if (!store) {
      return res.status(404).json({ success: false, message: 'Store not found' });
    }

    // Find all sellers associated with this store
    const sellers = await User.find({ store: storeId, role: 'seller' })
      .select('userName email'); // Select only userName and email

    // Combine the store data with the associated sellers
    const storeWithSellers = { ...store.toObject(), sellers };

    res.status(200).json(storeWithSellers);
  } catch (error) {
    logger.error('getStoreById error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch store' });
  }
};

// Update a store by ID
export const updateStore = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ success: false, message: 'Store not found' });
    if (String(store.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    const editableFields = ['name', 'location', 'description', 'image'];
    for (const field of editableFields) {
      if (Object.hasOwn(req.body, field)) store[field] = req.body[field];
    }
    if (Object.hasOwn(req.body, "coordinates")) {
      const coordinates = normalizeCoordinates(req.body.coordinates);
      if (req.body.coordinates != null && !coordinates) {
        return res.status(400).json({ success: false, message: 'Coordinates must contain valid latitude and longitude.' });
      }
      store.coordinates = coordinates;
    }
    await store.save();
    res.status(200).json(store);
  } catch (error) {
    logger.error('updateStore error:', error);
    res.status(400).json({ success: false, message: 'Could not update store' });
  }
};

// Delete a store by ID
export const deleteStore = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ success: false, message: 'Store not found' });
    if (String(store.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    await store.deleteOne();
    res.status(200).json({ success: true, message: 'Store deleted successfully' });
  } catch (error) {
    logger.error('deleteStore error:', error);
    res.status(500).json({ success: false, message: 'Could not delete store' });
  }
};
