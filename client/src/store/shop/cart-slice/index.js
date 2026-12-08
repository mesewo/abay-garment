import { createAppAsyncThunk } from "@/lib/create-app-async-thunk";
import axios from "axios";
import { createSlice } from "@reduxjs/toolkit";
import { getEffectivePrice } from "@/lib/utils";

const initialState = {
  cartItems: [],
  isLoading: false,
  isBulk: false,
  error: null,
};

const toRejection = (error) => ({
  message:
    error?.response?.data?.message || error?.message || "Something went wrong",
  status: error?.response?.status || 0,
});

export const addToCart = createAppAsyncThunk(
  "cart/addToCart",
  async (
    { userId, productId, quantity, isBulk, storeId, sellerId },
    { rejectWithValue }
  ) => {
    try {
      const response = await axios.post(`/api/shop/cart/add`, {
        userId,
        productId,
        quantity,
        isBulk,
        storeId,
        sellerId,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(toRejection(error));
    }
  }
);

export const fetchCartItems = createAppAsyncThunk(
  "cart/fetchCartItems",
  async (userId, { rejectWithValue }) => {
    try {
      const response = await axios.get(`/api/shop/cart/get/${userId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(toRejection(error));
    }
  }
);

export const deleteCartItem = createAppAsyncThunk(
  "cart/deleteCartItem",
  async ({ userId, productId, storeId }, { rejectWithValue }) => {
    try {
      const response = await axios.delete(`/api/shop/cart/${userId}/${productId}/${storeId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(toRejection(error));
    }
  }
);

export const updateCartQuantity = createAppAsyncThunk(
  "cart/updateCartQuantity",
  async ({ userId, productId, storeId, quantity }, { rejectWithValue }) => {
    try {
      const response = await axios.put(`/api/shop/cart/update-cart`, {
        userId,
        productId,
        storeId,
        quantity,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(toRejection(error));
    }
  }
);

const applyCart = (state, action) => {
  state.isLoading = false;
  state.error = null;
  const payloadData = action.payload?.data;
  if (payloadData && Array.isArray(payloadData.items)) {
    state.cartItems = {
      ...payloadData,
      items: payloadData.items.map((item) => {
        const price = item?.price ?? item?.productId?.price ?? null;
        const salePrice = item?.salePrice ?? item?.productId?.salePrice ?? null;
        return {
          ...item,
          price,
          salePrice,
          effectivePrice: getEffectivePrice({ price, salePrice }),
        };
      }),
    };
  } else {
    state.cartItems = payloadData;
  }
  state.isBulk = payloadData?.isBulk || false;
};

const keepCart = (state, action) => {
  state.isLoading = false;
  state.error = action.payload?.message || action.error?.message || null;
};

const shoppingCartSlice = createSlice({
  name: "shoppingCart",
  initialState,
  reducers: {
    clearCart: (state) => {
      state.cartItems = [];
      state.isBulk = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(addToCart.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(addToCart.fulfilled, applyCart)
      .addCase(addToCart.rejected, keepCart)
      .addCase(fetchCartItems.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchCartItems.fulfilled, applyCart)
      .addCase(fetchCartItems.rejected, (state, action) => {
        keepCart(state, action);
        if (action.payload?.status === 404) {
          state.cartItems = [];
          state.isBulk = false;
        }
      })
      .addCase(updateCartQuantity.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateCartQuantity.fulfilled, applyCart)
      .addCase(updateCartQuantity.rejected, keepCart)
      .addCase(deleteCartItem.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(deleteCartItem.fulfilled, applyCart)
      .addCase(deleteCartItem.rejected, keepCart);
  },
});
export const { clearCart } = shoppingCartSlice.actions;
export default shoppingCartSlice.reducer;
