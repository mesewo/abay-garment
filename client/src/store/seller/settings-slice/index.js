import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

export const updateSellerUsername = createAppAsyncThunk(
  "sellerSettings/updateUsername",
  async ({ newUsername }, { rejectWithValue }) => {
    try {
      const response = await axios.put("/api/seller/settings/update-username", { newUsername });
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update username");
    }
  }
);

export const updateSellerPassword = createAppAsyncThunk(
  "sellerSettings/updatePassword",
  async ({ currentPassword, newPassword }, { rejectWithValue }) => {
    try {
      const response = await axios.put("/api/seller/settings/update-password", {
        currentPassword,
        newPassword,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update password");
    }
  }
);

const sellerSettingsSlice = createSlice({
  name: "sellerSettings",
  initialState: {
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(updateSellerUsername.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateSellerUsername.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updateSellerUsername.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(updateSellerPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateSellerPassword.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updateSellerPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export default sellerSettingsSlice.reducer;