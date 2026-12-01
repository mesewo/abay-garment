// controllers/storeController.js
import mongoose from 'mongoose';
import Store from '../../models/Store.js';
import User from '../../models/User.js';

const resolveAssignedSellers = async (assignedSellers) => {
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

  return { sellerIds: sellers.map((seller) => seller._id) };
};

// Create a new store
export const createStore = async (req, res) => {
  const { name, location, description, assignedSellers, image } = req.body;

  try {
    const sellerResult = await resolveAssignedSellers(assignedSellers);
    if (sellerResult.error) {
      return res.status(400).json({ success: false, message: sellerResult.error });
    }

    const store = new Store({
      name,
      location,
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
    console.error("Error creating store:", err);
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

    const sellerResult = await resolveAssignedSellers(assignedSellers);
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
    const stores = await Store.find();
    // For each store, find sellers assigned to it
    const storesWithSellers = await Promise.all(
      stores.map(async (store) => {
        // Defensive: Only find sellers if store._id exists
        let sellers = [];
        try {
          sellers = await User.find({ store: store._id, role: 'seller' })
            .select('userName email');
        } catch (err) {
          console.error(`Error finding sellers for store ${store._id}:`, err);
        }
        return { ...store.toObject(), sellers };
      })
    );
    res.status(200).json(storesWithSellers);
  } catch (error) {
    console.error("getStores error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get a single store by ID
export const getStoreById = async (req, res) => {
  try {
    const storeId = req.params.id;
    const store = await Store.findById(storeId);

    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    // Find all sellers associated with this store
    const sellers = await User.find({ store: storeId, role: 'seller' })
      .select('userName email'); // Select only userName and email

    // Combine the store data with the associated sellers
    const storeWithSellers = { ...store.toObject(), sellers };

    res.status(200).json(storeWithSellers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update a store by ID
export const updateStore = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ message: 'Store not found' });
    if (String(store.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const editableFields = ['name', 'location', 'description', 'image'];
    for (const field of editableFields) {
      if (Object.hasOwn(req.body, field)) store[field] = req.body[field];
    }
    await store.save();
    res.status(200).json(store);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete a store by ID
export const deleteStore = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ message: 'Store not found' });
    if (String(store.createdBy) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    await store.deleteOne();
    res.status(200).json({ message: 'Store deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
