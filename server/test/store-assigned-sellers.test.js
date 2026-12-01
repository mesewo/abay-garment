import assert from "node:assert/strict";
import { test } from "node:test";
import Store from "../models/Store.js";
import User from "../models/User.js";
import { createStore, updateStoreSellers } from "../controllers/store-keeper/store-controller.js";

const response = () => ({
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
});

test("createStore returns 400 when assignedSellers is missing", async () => {
  const originalFind = User.find;
  let findCalled = false;
  User.find = () => {
    findCalled = true;
    throw new Error("Should not query users for invalid input");
  };

  try {
    const res = response();
    await createStore({ body: {}, user: { id: "owner-id" } }, res);

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /array of valid user IDs/);
    assert.equal(findCalled, false);
  } finally {
    User.find = originalFind;
  }
});

test("createStore rejects IDs that do not resolve to sellers", async () => {
  const originalFind = User.find;
  let query;
  User.find = (filter) => {
    query = filter;
    return { select: async () => [] };
  };

  try {
    const res = response();
    await createStore(
      {
        body: { name: "Test", assignedSellers: ["507f1f77bcf86cd799439011"] },
        user: { id: "owner-id" },
      },
      res
    );

    assert.deepEqual(query, {
      _id: { $in: ["507f1f77bcf86cd799439011"] },
      role: "seller",
    });
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /existing seller/);
  } finally {
    User.find = originalFind;
  }
});

test("updateStoreSellers returns 400 when assignedSellers is not an array", async () => {
  const originalFindById = Store.findById;
  const originalFind = User.find;
  Store.findById = async () => ({
    createdBy: "owner-id",
    assignedSellers: [],
  });
  User.find = () => {
    throw new Error("Should not query users for invalid input");
  };

  try {
    const res = response();
    await updateStoreSellers(
      {
        params: { storeId: "store-id" },
        body: { assignedSellers: "not-an-array" },
        user: { id: "owner-id" },
      },
      res
    );

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /array of valid user IDs/);
  } finally {
    Store.findById = originalFindById;
    User.find = originalFind;
  }
});
