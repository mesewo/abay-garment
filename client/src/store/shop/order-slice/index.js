import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import { createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  approvalURL: null,
  isLoading: false,
  orderId: null,
  orderIds: [],
  orderList: [],
  orderDetails: null,
  error: null,
};

export const createNewOrder = createAppAsyncThunk(
  "order/createNewOrder",
  async (orderData, { rejectWithValue }) => {
    try {
      const response = await axios.post("/api/shop/order/create", orderData);
      return response.data;
    } catch (err) {
      return rejectWithValue({ message: err.response?.data?.message || err.message, status: err.response?.status || 0 });
    }
  }
);

export const getAllOrdersByUserId = createAppAsyncThunk(
  "/order/getAllOrdersByUserId",
  async (userId) => {
    const response = await axios.get(
      `/api/shop/order/user/${userId}`
    );

    return response.data;
  }
);

export const getOrderDetails = createAppAsyncThunk(
  "/order/getOrderDetails",
  async (id) => {
    const response = await axios.get(
      `/api/shop/order/details/${id}`
    );

    return response.data;
  }
);

const shoppingOrderSlice = createSlice({
  name: "shoppingOrderSlice",
  initialState,
  reducers: {
    resetOrderDetails: (state) => {
      state.orderDetails = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createNewOrder.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createNewOrder.fulfilled, (state, action) => {
        state.isLoading = false;
        state.approvalURL = action.payload.approvalURL || null;
        state.orderIds = action.payload.orderIds || (action.payload.orderId ? [action.payload.orderId] : []);
        state.orderId = state.orderIds[0] || null;
        sessionStorage.setItem("currentOrderIds", JSON.stringify(state.orderIds));
      })
      .addCase(createNewOrder.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(getAllOrdersByUserId.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getAllOrdersByUserId.fulfilled, (state, action) => {
        state.isLoading = false;
        state.orderList = action.payload.data;
      })
      .addCase(getAllOrdersByUserId.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      })
      .addCase(getOrderDetails.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getOrderDetails.fulfilled, (state, action) => {
        state.isLoading = false;
        state.orderDetails = action.payload.data;
      })
      .addCase(getOrderDetails.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload?.message || action.error?.message || null;
      });
  },
});

export const { resetOrderDetails } = shoppingOrderSlice.actions;

export default shoppingOrderSlice.reducer;
