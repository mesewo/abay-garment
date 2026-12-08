import { createAsyncThunk } from "@reduxjs/toolkit";

function rejection(value, error) {
  const source = value && typeof value === "object" ? value : {};
  return {
    message:
      source.message ||
      (typeof value === "string" ? value : null) ||
      error?.response?.data?.message ||
      error?.message ||
      "Something went wrong",
    status: Number(source.status ?? error?.response?.status ?? 0),
  };
}

export function createAppAsyncThunk(type, payloadCreator) {
  return createAsyncThunk(type, async (arg, api) => {
    const appApi = {
      ...api,
      rejectWithValue: (value, meta) => api.rejectWithValue(rejection(value), meta),
    };
    try {
      return await payloadCreator(arg, appApi);
    } catch (error) {
      return api.rejectWithValue(rejection(null, error));
    }
  });
}
