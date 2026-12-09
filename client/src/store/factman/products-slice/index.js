import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  isLoading: false,
  productList: [],
  pagination: { page: 1, limit: 20, total: 0 },
  error: null,
};

export const addNewProduct = createAppAsyncThunk(
  "/products/addnewproduct",
  async (formData, { rejectWithValue }) => {
    try {
      const result = await axios.post(
        `/api/factman/products/add`,
        formData,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      return result?.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Unable to add product."
      );
    }
  }
);

export const fetchAllProducts = createAppAsyncThunk(
  "/products/fetchAllProducts",
  async (page = 1) => {
    const result = await axios.get(
      `/api/factman/products/get`, { params: { page, limit: 20 } }
    );

    return result?.data;
  }
);

export const editProduct = createAppAsyncThunk(
  "/products/editProduct",
  async ({ id, formData }, { rejectWithValue }) => {
    try {
      const result = await axios.put(
        `/api/factman/products/edit/${id}`,
        formData,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      return result?.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Unable to update product."
      );
    }
  }
);

export const deleteProduct = createAppAsyncThunk(
  "/products/deleteProduct",
  async (id) => {
    const result = await axios.delete(
      `/api/factman/products/delete/${id}`
    );

    return result?.data;
  }
);

const FactmanProductsSlice = createSlice({
  name: "factmanProducts",
  initialState,
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllProducts.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAllProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.productList = action.payload.data;
        state.pagination = { page: action.payload.page, limit: action.payload.limit, total: action.payload.total };
      })
      .addCase(fetchAllProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export default FactmanProductsSlice.reducer;
