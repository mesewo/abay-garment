import assert from "node:assert/strict";
import { test } from "node:test";
import Product from "../models/Product.js";
import { getFactoryProducts } from "../controllers/seller/product-controller.js";

test("returns only active factory products to sellers", async () => {
  const products = [{ _id: "product-1", isActive: true }];
  const originalFind = Product.find;
  let query;
  const response = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  Product.find = async (filter) => {
    query = filter;
    return products;
  };

  try {
    await getFactoryProducts({}, response);
    assert.deepEqual(query, { isActive: true });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, { success: true, data: products });
  } finally {
    Product.find = originalFind;
  }
});
