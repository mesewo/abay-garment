import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  isLoading: false,
  productList: [],
  productDetails: null,
  featuredStoreProducts: [],
  storeProducts: [],
  listPagination: { page: 1, limit: 20, total: 0 },
  storePagination: { page: 1, limit: 20, total: 0 },
  error: null,
};

export const fetchAllFilteredProducts = createAppAsyncThunk(
  "/products/fetchAllProducts",
  async ({ filterParams, sortParams, page = 1 }) => {
    const query = new URLSearchParams({
      ...filterParams,
      sortBy: sortParams,
      page: String(page),
      limit: "20",
    });

    const result = await axios.get(
      `/api/shop/products/get?${query}`
    );

    return result?.data;
  }
);

export const fetchProductDetails = createAppAsyncThunk(
  "/products/fetchProductDetails",
  async (id) => {
    const result = await axios.get(
      `/api/shop/products/get/${id}`
    );

    return result?.data;
  }
);

export const fetchPublicStoreProducts = createAppAsyncThunk(
  "/products/fetchPublicStoreProductsByStore",
  async (args) => {
    const { storeId, page = 1, category = "", keyword = "" } = typeof args === "string" ? { storeId: args } : args;
    const result = await axios.get(
      `/api/shop/products/public-store/${storeId}/products`, { params: { page, limit: 20, category, keyword } }
    );
    return result.data;
  }
);

// This function fetches products from a public store by its ID

export const fetchStoreProductStock = createAppAsyncThunk(
  "/products/fetchStoreProductStock",
  async ({ productId, storeId }) => {
    const result = await axios.get(
      `/api/shop/products/store-product-stock/${productId}/${storeId}`
    );
    return result.data;
  }
);

const shoppingProductSlice = createSlice({
  name: "shoppingProducts",
  initialState,
  reducers: {
    setProductDetails: (state) => {
      state.productDetails = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllFilteredProducts.pending, (state, action) => {
        state.isLoading = true;
      })
      .addCase(fetchAllFilteredProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.productList = action.payload.data;
        state.listPagination = { page: action.payload.page, limit: action.payload.limit, total: action.payload.total };
      })
      .addCase(fetchAllFilteredProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(fetchProductDetails.pending, (state, action) => {
        state.isLoading = true;
      })
      .addCase(fetchProductDetails.fulfilled, (state, action) => {
        state.isLoading = false;
        state.productDetails = action.payload.data;
      })
      .addCase(fetchProductDetails.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(fetchPublicStoreProducts.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchPublicStoreProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.storeProducts = action.payload.data || [];
        state.storePagination = { page: action.payload.page, limit: action.payload.limit, total: action.payload.total };
      })
      .addCase(fetchPublicStoreProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export const { setProductDetails } = shoppingProductSlice.actions;

export default shoppingProductSlice.reducer;
