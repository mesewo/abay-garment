import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import axios from "axios";
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  bulkCartItems: [],
  isLoading: false,
  error: null,
};

export const addToBulkCart = createAppAsyncThunk(
  "bulkCart/addToBulkCart",
  async ({ userId, productId, quantity }, thunkAPI) => {
    const response = await axios.post(
      `/api/shop/bulk-cart/add`,
      {
        userId,
        productId,
        quantity,
      }
    );
    return response.data;
  }
);



export const fetchBulkCartItems = createAppAsyncThunk(
  "bulkCart/fetchBulkCartItems",
  async (userId) => {
    const response = await axios.get(
      `/api/shop/bulk-cart/get/${userId}`
    );
    return response.data;
  }
);

export const deleteBulkCartItem = createAppAsyncThunk(
  "bulkCart/deleteBulkCartItem",
  async ({ userId, productId }) => {
    const response = await axios.delete(
      `/api/shop/bulk-cart/${userId}/${productId}`
    );
    return response.data;
  }
);

export const updateBulkCartQuantity = createAppAsyncThunk(
  "bulkCart/updateBulkCartQuantity",
  async ({ userId, productId, quantity }) => {
    const response = await axios.put(
      `/api/shop/bulk-cart/update-cart`,
      {
        userId,
        productId,
        quantity,
      }
    );
    return response.data;
  }
);

const bulkCartSlice = createSlice({
  name: "bulkCart",
  initialState,
  reducers: {
    clearBulkCart: (state) => {
      state.bulkCartItems = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(addToBulkCart.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(addToBulkCart.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bulkCartItems = action.payload.data.items || [];
      })
      .addCase(addToBulkCart.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(fetchBulkCartItems.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchBulkCartItems.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bulkCartItems = action.payload.data.items || [];
      })
      .addCase(fetchBulkCartItems.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
        if (action.payload?.status === 404) state.bulkCartItems = [];
      })
      .addCase(updateBulkCartQuantity.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateBulkCartQuantity.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bulkCartItems = action.payload.data.items || [];
      })
      .addCase(updateBulkCartQuantity.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(deleteBulkCartItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(deleteBulkCartItem.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bulkCartItems = action.payload.data.items || [];
      })
      .addCase(deleteBulkCartItem.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export const { clearBulkCart } = bulkCartSlice.actions;
export default bulkCartSlice.reducer;
