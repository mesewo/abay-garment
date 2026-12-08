import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  isLoading: false,
  searchResults: [],
  pagination: { page: 1, limit: 20, total: 0 },
  error: null,
};

export const getSearchResults = createAppAsyncThunk(
  "/order/getSearchResults",
  async ({ keyword, page = 1 }) => {
    const response = await axios.get(
      `/api/shop/search/${encodeURIComponent(keyword)}`,
      { params: { page, limit: 20 } }
    );

    return response.data;
  }
);

const searchSlice = createSlice({
  name: "searchSlice",
  initialState,
  reducers: {
    resetSearchResults: (state) => {
      state.searchResults = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getSearchResults.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getSearchResults.fulfilled, (state, action) => {
        state.isLoading = false;
        state.searchResults = action.payload.data;
        state.pagination = { page: action.payload.page, limit: action.payload.limit, total: action.payload.total };
      })
      .addCase(getSearchResults.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export const { resetSearchResults } = searchSlice.actions;

export default searchSlice.reducer;
