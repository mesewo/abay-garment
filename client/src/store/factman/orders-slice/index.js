import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  orderList: [],
  pagination: { page: 1, limit: 20, total: 0 },
  orderDetails: null,
  isLoading: false,
};

export const getAllOrdersForFactman = createAppAsyncThunk(
  "/order/getAllOrdersForFactman",
  async (page = 1) => {
    const response = await axios.get(
      `/api/factman/orders/get`, { params: { page, limit: 20 } }
    );

    return response.data;
  }
);

export const getOrderDetailsForFactman = createAppAsyncThunk(
  "/order/getOrderDetailsForFactman",
  async (id) => {
    const response = await axios.get(
      `/api/factman/orders/details/${id}`
    );

    return response.data;
  }
);

export const updateOrderStatus = createAppAsyncThunk(
  "/order/updateOrderStatus",
  async ({ id, orderStatus }) => {
    const response = await axios.put(
      `/api/factman/orders/update/${id}`,
      {
        orderStatus,
      }
    );

    return response.data;
  }
);

const factmanOrdersSlice = createSlice({
  name: "factmanOrdersSlice",
  initialState,
  reducers: {
    resetOrderDetails: (state) => {
      state.orderDetails = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getAllOrdersForFactman.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getAllOrdersForFactman.fulfilled, (state, action) => {
        state.isLoading = false;
        state.orderList = action.payload.data;
        state.pagination = { page: action.payload.page, limit: action.payload.limit, total: action.payload.total };
      })
      .addCase(getAllOrdersForFactman.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(getOrderDetailsForFactman.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getOrderDetailsForFactman.fulfilled, (state, action) => {
        state.isLoading = false;
        state.orderDetails = action.payload.data;
      })
      .addCase(getOrderDetailsForFactman.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export const { resetOrderDetails } = factmanOrdersSlice.actions;

export default factmanOrdersSlice.reducer;
