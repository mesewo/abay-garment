import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

export const fetchInventoryReport = createAppAsyncThunk(
  "storeKeeperReports/fetchInventoryReport",
  async () => {
    const res = await axios.get("/api/storekeeper/reports/inventory");
    return res.data;
  }
);




const storeKeeperReportSlice = createSlice({
  name: "storeKeeperReports",
  initialState: {
    salesTrend: [],
    inventory: [],
    loading: false,
    error: null,
    
  },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchInventoryReport.pending, state => { 
        state.loading = true; })
      .addCase(fetchInventoryReport.fulfilled, (state, action) => {
        state.inventory = action.payload;
        state.loading = false;
      })
      .addCase(fetchInventoryReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  }
});

export default storeKeeperReportSlice.reducer;