import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  userActivity: [],
  salesTrend: [],
  loading: false,
  error: null,
};

// Async thunk to fetch user activity report
export const generateUserActivityReport = createAppAsyncThunk(
  "factmanReports/generateUserActivityReport",
  async ({ days }, { rejectWithValue }) => {
    try {
      const response = await axios.get(`/api/factman/reports/user-activity?days=${days}`);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch user activity report");
    }
  }
);

// Async thunk to fetch sales trend report
export const generateSalesTrendReport = createAppAsyncThunk(
  "factmanReports/generateSalesTrendReport",
  async ({ start, end, role, search }, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (start) params.append("start", start);
      if (end) params.append("end", end);
      if (role) params.append("role", role);
      if (search) params.append("search", search);

      const response = await axios.get(`/api/factman/reports/sales-trend?${params.toString()}`);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || "Failed to fetch sales trend report");
    }
  }
);

const reportsSlice = createSlice({
  name: "factmanReports",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(generateUserActivityReport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(generateUserActivityReport.fulfilled, (state, action) => {
        state.loading = false;
        state.userActivity = action.payload;
      })
      .addCase(generateUserActivityReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(generateSalesTrendReport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(generateSalesTrendReport.fulfilled, (state, action) => {
        state.loading = false;
        state.salesTrend = action.payload;
      })
      .addCase(generateSalesTrendReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export default reportsSlice.reducer;