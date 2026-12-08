import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

export const updateStorekeeperUsername = createAppAsyncThunk(
  "storekeeperSettings/updateUsername",
  async ({ newUsername }, { rejectWithValue }) => {
    try {
      const response = await axios.put("/api/storekeeper/settings/update-username", { newUsername });
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update username");
    }
  }
);

export const updateStorekeeperPassword = createAppAsyncThunk(
  "storekeeperSettings/updatePassword",
  async ({ currentPassword, newPassword }, { rejectWithValue }) => {
    try {
      const response = await axios.put("/api/storekeeper/settings/update-password", {
        currentPassword,
        newPassword,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to update password");
    }
  }
);

const storekeeperSettingsSlice = createSlice({
  name: "storekeeperSettings",
  initialState: {
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(updateStorekeeperUsername.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateStorekeeperUsername.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updateStorekeeperUsername.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(updateStorekeeperPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateStorekeeperPassword.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updateStorekeeperPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export default storekeeperSettingsSlice.reducer;