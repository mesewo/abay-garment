import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  transactions: [],
  requests: [],
  stats: {},
  refunds: [],
  refundsLoading: false,
  loading: false,
  error: null,
};

const getErrorMessage = (error) =>
  error.response?.data?.message || error.message;

export const fetchAccountantTransactions = createAppAsyncThunk(
  "accountant/fetchTransactions",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axios.get("/api/accountant/transactions");
      return data.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchAccountantRequests = createAppAsyncThunk(
  "accountant/fetchRequests",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axios.get("/api/accountant/requests");
      return data.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchAccountantStats = createAppAsyncThunk(
  "accountant/fetchStats",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axios.get("/api/accountant/stats");
      return data.stats;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const fetchAccountantRefunds = createAppAsyncThunk(
  "accountant/fetchRefunds",
  async ({ status = "due", page = 1 } = {}, { rejectWithValue }) => {
    try {
      const { data } = await axios.get("/api/accountant/refunds", { params: { status, page } });
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const completeAccountantRefund = createAppAsyncThunk(
  "accountant/completeRefund",
  async ({ id, providerReference, note }, { rejectWithValue }) => {
    try {
      const { data } = await axios.post(`/api/accountant/refunds/${id}/complete`, { providerReference, note });
      return data.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

const accountantSlice = createSlice({
  name: "accountant",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAccountantTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAccountantTransactions.fulfilled, (state, action) => {
        state.loading = false;
        state.transactions = action.payload || [];
      })
      .addCase(fetchAccountantTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || "Failed to load transactions";
      })
      .addCase(fetchAccountantRequests.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAccountantRequests.fulfilled, (state, action) => {
        state.loading = false;
        state.requests = action.payload || [];
      })
      .addCase(fetchAccountantRequests.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || action.error?.message || "Failed to load requests";
      })
      .addCase(fetchAccountantStats.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchAccountantStats.fulfilled, (state, action) => {
        state.stats = action.payload || {};
      })
      .addCase(fetchAccountantStats.rejected, (state, action) => {
        state.error = action.payload?.message || action.error?.message || "Failed to load stats";
      })
      .addCase(fetchAccountantRefunds.pending, (state) => {
        state.refundsLoading = true;
        state.error = null;
      })
      .addCase(fetchAccountantRefunds.fulfilled, (state, action) => {
        state.refundsLoading = false;
        state.refunds = action.payload?.data || [];
      })
      .addCase(fetchAccountantRefunds.rejected, (state, action) => {
        state.refundsLoading = false;
        state.error = action.payload?.message || action.error?.message || "Failed to load refunds";
      })
      .addCase(completeAccountantRefund.fulfilled, (state, action) => {
        state.refunds = state.refunds.filter((refund) => refund._id !== action.payload?._id);
      });
  },
});

export default accountantSlice.reducer;
