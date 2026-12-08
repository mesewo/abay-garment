import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from '@reduxjs/toolkit';
import axios from "axios";

export const fetchStorekeeperDashboardStats = createAppAsyncThunk(
  'storekeeperDashboard/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get('/api/storekeeper/stats', {withCredentials: true});
      return response.data;
    } catch (err) {
      return rejectWithValue(err.response.data);
    }
  }
);

export const fetchRecentProductRequests = createAppAsyncThunk(
  'storekeeperDashboard/fetchRecentProductRequests',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get('/api/storekeeper/recent-requests', { withCredentials: true });
      return response.data.data;
    } catch (err) {
      return rejectWithValue(err.response.data);
    }
  }
);

const initialState = {
  stats: null,
  recentRequests: [], 
  loading: false,
  error: null
};

const storekeeperDashboardSlice = createSlice({
  name: 'storekeeperDashboard',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStorekeeperDashboardStats.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchStorekeeperDashboardStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload;
      })
      .addCase(fetchStorekeeperDashboardStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(fetchRecentProductRequests.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchRecentProductRequests.fulfilled, (state, action) => {
        state.loading = false;
        state.recentRequests = action.payload;
      })
      .addCase(fetchRecentProductRequests.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  }
});

export default storekeeperDashboardSlice.reducer;
