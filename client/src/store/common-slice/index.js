import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  isLoading: false,
  featureImageList: [],
  error: null,
};

export const getFeatureImages = createAppAsyncThunk(
  "/order/getFeatureImages",
  async () => {
    const response = await axios.get(
      `/api/common/feature/get`
    );

    return response.data;
  }
);

export const addFeatureImage = createAppAsyncThunk(
  "/order/addFeatureImage",
  async (image) => {
    const response = await axios.post(
      `/api/common/feature/add`,
      { image }
    );

    return response.data;
  }
);
export const deleteFeatureImage = createAppAsyncThunk(
  "/order/deleteFeatureImage",
  async (id) => {
    const response = await axios.delete(
      `/api/common/feature/delete/${id}`
    );
    return response.data;
  }
);

const commonSlice = createSlice({
  name: "commonSlice",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getFeatureImages.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getFeatureImages.fulfilled, (state, action) => {
        state.isLoading = false;
        state.featureImageList = action.payload.data;
      })
      .addCase(getFeatureImages.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(deleteFeatureImage.fulfilled, (state, action) => {
        state.featureImageList = state.featureImageList.filter(
          (img) => img._id !== action.meta.arg
        );
      })
      .addCase(addFeatureImage.fulfilled, (state, action) => {
        state.featureImageList.push(action.payload.data);
      })
      .addCase(addFeatureImage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export default commonSlice.reducer;
