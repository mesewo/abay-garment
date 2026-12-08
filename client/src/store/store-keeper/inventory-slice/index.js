import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  inventory: [],
  lowStockItems: [],
  loading: false,
  error: null,
  pagination: { page: 1, limit: 20, total: 0 }
};

export const fetchInventory = createAppAsyncThunk(
  "inventory/fetchAll",
    async (args = "", { rejectWithValue }) => {
    try {
      const { filter = "", page = 1, category = "all", timeRange = "all", status = "all" } = typeof args === "string" ? { filter: args } : args;
      let url = "/api/storekeeper/inventory";
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (filter) params.set("filter", filter);
      params.set("category", category);
      params.set("timeRange", timeRange);
      params.set("status", status);
      const response = await axios.get(`${url}?${params}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response.data.message);
    }
  }
);

export const updateStock = createAppAsyncThunk(
  "inventory/updateStock",
  async ({ productId, quantity, notes }, { rejectWithValue }) => {
    try {
      const response = await axios.put(`/api/storekeeper/inventory/${productId}`, {
        quantity,
        notes
      });
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response.data.message);
    }
  }
);

const StoreKeeperInventorySlice = createSlice({
  name: "inventory",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInventory.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchInventory.fulfilled, (state, action) => {
        state.loading = false;
        state.inventory = action.payload.data || [];
        state.pagination = { page: action.payload.page, limit: action.payload.limit, total: action.payload.total };
        state.lowStockItems = state.inventory.filter(
          (item) =>
            (item.totalStock ?? 0) <= (item.lowStockThreshold ?? 5)
        );
      })
      .addCase(updateStock.fulfilled, (state, action) => {
        const index = state.inventory.findIndex(
          item => item._id === action.payload._id
        );
        if (index !== -1) {
          state.inventory[index] = action.payload;
        }
      })
      .addMatcher(
        (action) => action.type.endsWith("/rejected"),
        (state, action) => {
          state.loading = false;
          state.error = action.payload?.message || action.error?.message || null;
        }
      );
  }
});

export default StoreKeeperInventorySlice.reducer;
