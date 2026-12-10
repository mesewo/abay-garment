import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

export const fetchWishlist = createAppAsyncThunk(
  "wishlist/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axios.get("/api/shop/wishlist", { withCredentials: true });
      return data.products;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Could not load wishlist.");
    }
  }
);

export const addWishlistProduct = createAppAsyncThunk(
  "wishlist/add",
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(`/api/shop/wishlist/${productId}`, {}, { withCredentials: true });
      return data.products;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Could not update wishlist.");
    }
  }
);

export const removeWishlistProduct = createAppAsyncThunk(
  "wishlist/remove",
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await axios.delete(`/api/shop/wishlist/${productId}`, { withCredentials: true });
      return data.products;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Could not update wishlist.");
    }
  }
);

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: { products: [], status: "idle", error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.products = action.payload;
        state.status = "succeeded";
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload?.message || action.error.message;
      })
      .addCase(addWishlistProduct.pending, (state) => {
        state.error = null;
      })
      .addCase(addWishlistProduct.fulfilled, (state, action) => {
        state.products = action.payload;
      })
      .addCase(addWishlistProduct.rejected, (state, action) => {
        state.error = action.payload?.message || action.error.message;
      })
      .addCase(removeWishlistProduct.pending, (state) => {
        state.error = null;
      })
      .addCase(removeWishlistProduct.fulfilled, (state, action) => {
        state.products = action.payload;
      })
      .addCase(removeWishlistProduct.rejected, (state, action) => {
        state.error = action.payload?.message || action.error.message;
      });
  },
});

export default wishlistSlice.reducer;
