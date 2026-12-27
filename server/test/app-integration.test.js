import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoMemoryReplSet } from "mongodb-memory-server";

const mocks = vi.hoisted(() => ({
  sendMail: vi.fn(),
  sendOtpEmail: vi.fn(),
  verifyGoogleToken: vi.fn(),
}));

vi.mock("../utils/mailer.js", () => ({
  sendMail: mocks.sendMail,
  sendOtpEmail: mocks.sendOtpEmail,
  default: { sendMail: mocks.sendMail, sendOtpEmail: mocks.sendOtpEmail },
}));

vi.mock("google-auth-library", () => ({
  OAuth2Client: class {
    verifyIdToken(...args) {
      return mocks.verifyGoogleToken(...args);
    }
  },
}));

process.env.JWT_SECRET = "integration-test-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.API_PUBLIC_URL = "http://localhost:5000";
process.env.GOOGLE_CLIENT_ID = "google-test-client";
process.env.CHAPA_SECRET_KEY = "chapa-test-secret";
process.env.CHAPA_WEBHOOK_SECRET = "webhook-test-secret";
process.env.MONGOMS_DOWNLOAD_DIR ||= path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../node_modules/.cache/mongodb-binaries");

const csrf = { "X-Requested-With": "XMLHttpRequest" };
let mongo;
let mongoUri;
let app;
let signAuthToken;
let User;
let PendingUser;
let Product;
let Store;
let StoreProduct;
let Order;
let Cart;
let Address;
let BulkCart;
let ProductRequest;
let Refund;
let ContactMessage;
let Wishlist;
let buyer;

const createUser = async (role = "buyer", extra = {}) => User.create({
  userName: `${role}_${Math.random().toString(36).slice(2, 10)}`,
  email: `${role}_${Math.random().toString(36).slice(2, 10)}@example.com`,
  password: "fake-hash-for-test",
  role,
  ...extra,
});

const cookieFor = (user) => `token=${signAuthToken(user)}`;
const authed = (agent, user) => agent.set("Cookie", cookieFor(user));

const createCatalogFixture = async ({ stock = 5, price = 100, salePrice = 80 } = {}) => {
  const seller = await createUser("seller");
  const store = await Store.create({ name: "Test Store", createdBy: seller._id, assignedSellers: [seller._id] });
  const product = await Product.create({
    title: "Test Garment",
    description: "Test description",
    image: "https://example.test/image.png",
    category: "men",
    price,
    salePrice,
    totalStock: 50,
    seller: seller._id,
  });
  const mapping = await StoreProduct.create({ product: product._id, store: store._id, seller: seller._id, quantity: stock });
  return { seller, store, product, mapping };
};

const createOrderBody = (items, extra = {}) => ({
  cartItems: items.map(({ productId, storeId, quantity = 1 }) => ({ productId: String(productId), storeId: String(storeId), quantity })),
  addressInfo: { address: "1 Test Road", city: "Addis Ababa", pincode: "1000", phone: "0911000000" },
  paymentMethod: "cash",
  ...extra,
});

beforeAll(async () => {
  if (process.env.TEST_MONGODB_URI) {
    mongoUri = process.env.TEST_MONGODB_URI;
  } else {
    mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    mongoUri = mongo.getUri();
  }
  await mongoose.connect(mongoUri);
  ({ default: app } = await import("../app.js"));
  ({ signAuthToken } = await import("../middleware/auth.js"));
  ({ default: User } = await import("../models/User.js"));
  ({ default: PendingUser } = await import("../models/PendingUser.js"));
  ({ default: Product } = await import("../models/Product.js"));
  ({ default: Store } = await import("../models/Store.js"));
  ({ default: StoreProduct } = await import("../models/StoreProduct.js"));
  ({ default: Order } = await import("../models/Order.js"));
  ({ default: Cart } = await import("../models/Cart.js"));
  ({ default: Address } = await import("../models/Address.js"));
  ({ default: BulkCart } = await import("../models/BulkCart.js"));
  ({ default: ProductRequest } = await import("../models/ProductRequest.js"));
  ({ default: Refund } = await import("../models/Refund.js"));
  ({ default: ContactMessage } = await import("../models/ContactMessage.js"));
  ({ default: Wishlist } = await import("../models/Wishlist.js"));
}, 180_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  await Promise.all(
    [User, PendingUser, Product, Store, StoreProduct, Order, Cart, Address, BulkCart, ProductRequest, Refund, ContactMessage, Wishlist]
      .map((model) => model.deleteMany({}))
  );
  mocks.sendMail.mockReset().mockResolvedValue({ accepted: [] });
  mocks.sendOtpEmail.mockReset().mockResolvedValue(undefined);
  mocks.verifyGoogleToken.mockReset();
  buyer = await createUser("buyer");
});

describe("app health and route guards", () => {
  it("allows cache-control in preflight requests from the configured frontend", async () => {
    const response = await request(app)
      .options("/api/auth/check-auth")
      .set("Origin", process.env.CLIENT_URL)
      .set("Access-Control-Request-Method", "GET")
      .set("Access-Control-Request-Headers", "cache-control,x-requested-with");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(process.env.CLIENT_URL);
    expect(
      response.headers["access-control-allow-headers"]
        .toLowerCase()
        .split(",")
        .map((header) => header.trim())
    ).toContain("cache-control");
  });

  it("reports 503 until MongoDB is connected and 200 when ready", async () => {
    await mongoose.disconnect();
    const unavailable = await request(app).get("/api/health");
    const unavailableHealthz = await request(app).get("/healthz");
    expect(unavailable.status).toBe(503);
    expect(unavailableHealthz.status).toBe(503);
    expect(unavailableHealthz.body).toMatchObject({ success: false, status: "unavailable" });
    expect(unavailable.headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    await mongoose.connect(mongoUri);
    const available = await request(app).get("/api/health");
    const availableHealthz = await request(app).get("/healthz");
    expect(available.status).toBe(200);
    expect(availableHealthz.status).toBe(200);
    expect(availableHealthz.body).toMatchObject({ success: true, status: "ok" });
    expect(available.headers["x-request-id"]).not.toBe(unavailable.headers["x-request-id"]);
    expect(available.headers["x-request-id"]).toBeTruthy();
  });

  const roleMounts = [
    ["admin accountant", "get", "/api/admin/accountant/transactions"],
    ["admin dashboard", "get", "/api/admin/dashboard-stats"],
    ["admin products", "get", "/api/admin/products/get"],
    ["admin orders", "get", "/api/admin/orders/get"],
    ["admin users", "get", "/api/admin/users/"],
    ["admin reports", "get", "/api/admin/reports/sales-trend"],
    ["admin feedback", "get", "/api/admin/feedback/"],
    ["admin settings", "get", "/api/admin/settings/"],
    ["admin features", "get", "/api/admin/features/get"],
    ["accountant", "get", "/api/accountant/transactions"],
    ["accountant refunds", "get", "/api/accountant/refunds"],
    ["accountant refund completion", "post", "/api/accountant/refunds/507f1f77bcf86cd799439011/complete"],
    ["factman products", "get", "/api/factman/products/get"],
    ["factman orders", "get", "/api/factman/orders/get"],
    ["factman users", "get", "/api/factman/users/"],
    ["factman reports", "get", "/api/factman/reports/sales-trend"],
    ["factman feedback", "get", "/api/factman/feedback/"],
    ["factman settings", "put", "/api/factman/settings/update-username"],
    ["factman features", "get", "/api/factman/features/get"],
    ["factman dashboard", "get", "/api/factman/dashboard-stats"],
    ["seller products", "get", "/api/seller/products/factory"],
    ["seller stores", "get", "/api/seller/stores/"],
    ["seller reports", "get", "/api/seller/reports/sales"],
    ["seller orders", "get", "/api/seller/orders/get"],
    ["seller settings", "put", "/api/seller/settings/update-username"],
    ["seller dashboard", "get", "/api/seller/dashboard-stats"],
    ["seller requests", "delete", "/api/seller/requests/507f1f77bcf86cd799439011"],
    ["storekeeper stores", "get", "/api/storekeeper/stores/"],
    ["storekeeper users", "get", "/api/storekeeper/users/"],
    ["storekeeper inventory", "get", "/api/storekeeper/inventory/"],
    ["storekeeper reports", "get", "/api/storekeeper/reports/sales-trend"],
    ["storekeeper settings", "put", "/api/storekeeper/settings/update-username"],
    ["storekeeper dashboard", "get", "/api/storekeeper/stats"],
  ];

  it.each(roleMounts)("%s returns 401 without a cookie and 403 for the wrong role", async (_name, method, path) => {
    expect((await request(app)[method](path).set(csrf)).status).toBe(401);
    expect((await authed(request(app)[method](path).set(csrf), buyer)).status).toBe(403);
  });

  it.each([
    ["cart", "get", "/api/shop/cart/get/507f1f77bcf86cd799439011"],
    ["bulk cart", "get", "/api/shop/bulk-cart/get/507f1f77bcf86cd799439011"],
    ["address", "get", "/api/shop/address/get/507f1f77bcf86cd799439011"],
    ["my orders", "get", "/api/shop/order/user/507f1f77bcf86cd799439011"],
    ["order creation", "post", "/api/shop/order/create"],
  ])("buyer-only %s route denies other authenticated roles", async (_name, method, path) => {
    const seller = await createUser("seller");
    expect((await authed(request(app)[method](path).set(csrf), seller)).status).toBe(403);
  });

  it.each([
    ["cart", "/api/shop/cart/get/507f1f77bcf86cd799439011"],
    ["bulk cart", "/api/shop/bulk-cart/__guard_probe"],
    ["address", "/api/shop/address/get/507f1f77bcf86cd799439011"],
    ["order", "/api/shop/order/user/507f1f77bcf86cd799439011"],
    ["shop users", "/api/shop/users/me"],
    ["notifications", "/api/notifications"],
  ])("authenticated %s mount rejects requests without a cookie", async (_name, path) => {
    expect((await request(app).get(path)).status).toBe(401);
  });
});

describe("registration and authentication", () => {
  it("registers, verifies OTP, and logs in", async () => {
    const email = "newbuyer@example.com";
    const password = "SecurePass123!";
    const registered = await request(app).post("/api/auth/register").set(csrf).send({ userName: "newbuyer", email, password });
    expect(registered.status).toBe(200);
    const otp = mocks.sendOtpEmail.mock.calls.at(-1)[1];
    const verified = await request(app).post("/api/auth/verify-email-otp").set(csrf).send({ email, otp });
    expect(verified.status).toBe(200);
    const loggedIn = await request(app).post("/api/auth/login").set(csrf).send({ email, password });
    expect(loggedIn.status).toBe(200);
    expect(loggedIn.headers["set-cookie"][0]).toContain("token=");
    expect((await request(app).get("/api/auth/check-auth").set("Cookie", loggedIn.headers["set-cookie"])).status).toBe(200);
  });

  it("rejects a wrong OTP and increments the attempt count", async () => {
    const pending = await PendingUser.create({ userName: "wrongotp", email: "wrongotp@example.com", password: "hash-pass", otpHash: "0".repeat(64), otpExpire: new Date(Date.now() + 60_000) });
    const response = await request(app).post("/api/auth/verify-email-otp").set(csrf).send({ email: pending.email, otp: "123456" });
    expect(response.status).toBe(400);
    expect((await PendingUser.findById(pending._id)).attempts).toBe(1);
  });

  it("rejects an expired OTP", async () => {
    await PendingUser.create({ userName: "expiredotp", email: "expiredotp@example.com", password: "hash-pass", otpHash: "0".repeat(64), otpExpire: new Date(Date.now() - 1_000) });
    const response = await request(app).post("/api/auth/verify-email-otp").set(csrf).send({ email: "expiredotp@example.com", otp: "123456" });
    expect(response.status).toBe(400);
    expect(await PendingUser.countDocuments({ email: "expiredotp@example.com" })).toBe(0);
  });

  it("rejects and removes a pending registration after the OTP attempt cap", async () => {
    await PendingUser.create({ userName: "cappedotp", email: "cappedotp@example.com", password: "hash-pass", otpHash: "0".repeat(64), otpExpire: new Date(Date.now() + 60_000), attempts: 5 });
    const response = await request(app).post("/api/auth/verify-email-otp").set(csrf).send({ email: "cappedotp@example.com", otp: "123456" });
    expect(response.status).toBe(429);
    expect(await PendingUser.countDocuments({ email: "cappedotp@example.com" })).toBe(0);
  });

  it("locks login after five failures and permits login after the lock expires", async () => {
    const password = "SecurePass123!";
    const user = await createUser("buyer", { password: await bcrypt.hash(password, 4) });
    const login = (value) =>
      request(app).post("/api/auth/login").set(csrf).send({
        email: user.email,
        password: value,
      });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await login("WrongPass123!")).status).toBe(401);
    }

    const lockedUser = await User.findById(user._id);
    expect(lockedUser.failedLoginAttempts).toBe(5);
    expect(lockedUser.lockUntil.getTime()).toBeGreaterThan(Date.now());
    expect((await login(password)).status).toBe(401);

    lockedUser.lockUntil = new Date(Date.now() - 1);
    await lockedUser.save();
    const unlockedLogin = await login(password);
    expect(unlockedLogin.status).toBe(200);
    const resetUser = await User.findById(user._id);
    expect(resetUser.failedLoginAttempts).toBe(0);
    expect(resetUser.lockUntil).toBeUndefined();
  });

  it("enforces the resend OTP email cooldown without sending another email", async () => {
    const email = "cooldown-otp@example.com";
    await PendingUser.create({
      userName: "cooldownotp",
      email,
      password: "hash-pass",
      otpHash: "0".repeat(64),
      otpExpire: new Date(Date.now() + 60_000),
      emailSendLastAt: new Date(),
      emailSendWindowStartedAt: new Date(),
      emailSendCount: 1,
    });

    const response = await request(app)
      .post("/api/auth/resend-otp")
      .set(csrf)
      .send({ email });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, message: "If this email can be registered, we sent a code." });
    expect(mocks.sendOtpEmail).not.toHaveBeenCalled();
  });

  it("returns the same response for resend OTP when no pending registration exists", async () => {
    const response = await request(app).post("/api/auth/resend-otp").set(csrf).send({ email: "absent-otp@example.com" });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, message: "If this email can be registered, we sent a code." });
    expect(mocks.sendOtpEmail).not.toHaveBeenCalled();
  });

  it("uses a neutral forgot-password response when email sending is cooling down", async () => {
    const email = "cooldown-reset@example.com";
    await createUser("buyer", {
      email,
      emailSendLastAt: new Date(),
      emailSendWindowStartedAt: new Date(),
      emailSendCount: 1,
    });

    const response = await request(app)
      .post("/api/auth/forgot-password")
      .set(csrf)
      .send({ email });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(mocks.sendMail).not.toHaveBeenCalled();
    expect((await User.findOne({ email })).resetPasswordToken).toBeUndefined();
  });

  it("revokes existing tokens when logging out all sessions", async () => {
    const user = await createUser("buyer");
    const oldCookie = cookieFor(user);
    const response = await request(app)
      .post("/api/auth/logout-all")
      .set(csrf)
      .set("Cookie", oldCookie);

    expect(response.status).toBe(200);
    expect(response.headers["set-cookie"][0]).toContain("token=");
    expect((await User.findById(user._id)).tokenVersion).toBe(1);
    expect((await request(app).get("/api/auth/check-auth").set("Cookie", oldCookie)).status).toBe(401);
  });

  it("returns a renewed cookie after password change and invalidates the old token", async () => {
    const seller = await createUser("seller", {
      password: await bcrypt.hash("CurrentPass123!", 4),
    });
    const oldCookie = cookieFor(seller);
    const response = await request(app)
      .put("/api/seller/settings/update-password")
      .set(csrf)
      .set("Cookie", oldCookie)
      .send({ currentPassword: "CurrentPass123!", newPassword: "ChangedPass123!" });

    expect(response.status).toBe(200);
    const renewedCookie = response.headers["set-cookie"]
      .find((cookie) => cookie.startsWith("token="))
      .split(";")[0];
    expect(renewedCookie).toBeTruthy();
    expect((await request(app).get("/api/auth/check-auth").set("Cookie", oldCookie)).status).toBe(401);
    expect((await request(app).get("/api/auth/check-auth").set("Cookie", renewedCookie)).status).toBe(200);
  });

  it("rejects Google credentials with an unverified email", async () => {
    mocks.verifyGoogleToken.mockResolvedValue({ getPayload: () => ({ email: "unverified@example.com", email_verified: false }) });
    const response = await request(app).post("/api/auth/google").set(csrf).send({ credential: "fake-google-token" });
    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/not verified/i);
  });
});

describe("orders, payments, and ownership", () => {
  it("returns live store availability with cart items", async () => {
    const { seller, store, product, mapping } = await createCatalogFixture({ stock: 7 });
    await Cart.create({
      userId: buyer._id,
      items: [{ productId: product._id, storeId: store._id, sellerId: seller._id, quantity: 2 }],
    });

    const response = await authed(
      request(app).get(`/api/shop/cart/get/${buyer._id}`),
      buyer
    );

    expect(response.status).toBe(200);
    expect(response.body.data.items[0].availableStock).toBe(7);
    expect(String(response.body.data.items[0].productId)).toBe(String(product._id));
    expect((await StoreProduct.findById(mapping._id)).quantity).toBe(7);
  });

  it("keeps the same product as separate cart rows for two stores", async () => {
    const seller = await createUser("seller");
    const sellerTwo = await createUser("seller");
    const store = await Store.create({ name: "Cart Store One", createdBy: seller._id, assignedSellers: [seller._id] });
    const storeTwo = await Store.create({ name: "Cart Store Two", createdBy: sellerTwo._id, assignedSellers: [sellerTwo._id] });
    const product = await Product.create({ title: "Shared Garment", description: "Shared", image: "https://example.test/shared.png", category: "men", price: 30, totalStock: 20, seller: seller._id });
    await StoreProduct.create([{ product: product._id, store: store._id, seller: seller._id, quantity: 5 }, { product: product._id, store: storeTwo._id, seller: sellerTwo._id, quantity: 9 }]);

    for (const storeId of [store._id, storeTwo._id]) {
      const added = await authed(request(app).post("/api/shop/cart/add").set(csrf), buyer).send({ productId: String(product._id), storeId: String(storeId), quantity: 2 });
      expect(added.status).toBe(200);
    }
    const fetched = await authed(request(app).get(`/api/shop/cart/get/${buyer._id}`), buyer);
    expect(fetched.body.data.items).toHaveLength(2);
    expect(fetched.body.data.items.map((item) => item.availableStock).sort()).toEqual([5, 9]);

    const update = await authed(request(app).put("/api/shop/cart/update-cart").set(csrf), buyer).send({ productId: String(product._id), storeId: String(store._id), quantity: 3 });
    expect(update.status).toBe(200);
    expect(update.body.data.items.find((item) => String(item.storeId) === String(store._id)).quantity).toBe(3);
    expect(update.body.data.items.find((item) => String(item.storeId) === String(storeTwo._id)).quantity).toBe(2);
  });

  it("allows only one parallel password reset to consume a token", async () => {
    const token = "parallel-reset-token";
    const hashedToken = (await import("node:crypto")).createHash("sha256").update(token).digest("hex");
    const user = await createUser("buyer", { resetPasswordToken: hashedToken, resetPasswordExpire: new Date(Date.now() + 60_000) });
    const perform = (password) => request(app).post("/api/auth/reset-password").set(csrf).send({ token, password });
    const [first, second] = await Promise.all([perform("FirstSecurePass123!"), perform("SecondSecurePass123!")]);
    expect([first.status, second.status].sort()).toEqual([200, 400]);
    const updated = await User.findById(user._id);
    expect(updated.resetPasswordToken).toBeUndefined();
    expect(updated.tokenVersion).toBe(1);
    expect(await bcrypt.compare("FirstSecurePass123!", updated.password) || await bcrypt.compare("SecondSecurePass123!", updated.password)).toBe(true);
  });

  it("rejects assigning a seller to a second store", async () => {
    const storeKeeper = await createUser("store_keeper");
    const seller = await createUser("seller");
    const existingStore = await Store.create({ name: "Existing", createdBy: storeKeeper._id, assignedSellers: [seller._id] });
    await User.updateOne({ _id: seller._id }, { store: existingStore._id });
    const response = await authed(request(app).post("/api/storekeeper/stores/").set(csrf), storeKeeper).send({ name: "Other", assignedSellers: [String(seller._id)] });
    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/already assigned to a different store/i);
  });

  it("rejects checkout above store stock without reserving or creating an order", async () => {
    const { store, product, mapping } = await createCatalogFixture({ stock: 1 });
    const response = await authed(
      request(app).post("/api/shop/order/create").set(csrf),
      buyer
    ).send(createOrderBody([{ productId: product._id, storeId: store._id, quantity: 2 }]));

    expect(response.status).toBe(409);
    expect((await StoreProduct.findById(mapping._id)).quantity).toBe(1);
    expect(await Order.countDocuments({ userId: buyer._id })).toBe(0);
  });

  it("only lets the assigned seller verify a paid order QR code", async () => {
    const assignedSeller = await createUser("seller");
    const otherSeller = await createUser("seller");
    const order = await Order.create({
      userId: buyer._id,
      seller: assignedSeller._id,
      orderItems: [],
      totalAmount: 10,
      paymentMethod: "chapa",
      paymentStatus: "paid",
      orderStatus: "confirmed",
    });

    const denied = await authed(
      request(app).post("/api/payment/verify-qr/verify").set(csrf),
      otherSeller
    ).send({ orderId: String(order._id) });
    expect(denied.status).toBe(403);
    expect((await Order.findById(order._id)).isQRVerified).toBe(false);

    const accepted = await authed(
      request(app).post("/api/payment/verify-qr/verify").set(csrf),
      assignedSeller
    ).send({ orderId: String(order._id) });
    expect(accepted.status).toBe(200);
    expect((await Order.findById(order._id)).isQRVerified).toBe(true);
  });

  it("hides QR order lookup from other sellers and returns only the minimal order data", async () => {
    const assignedSeller = await createUser("seller");
    const otherSeller = await createUser("seller");
    const order = await Order.create({
      userId: buyer._id,
      seller: assignedSeller._id,
      orderItems: [{ title: "QR Garment", quantity: 2, productId: new mongoose.Types.ObjectId(), price: 10 }],
      totalAmount: 20,
      paymentMethod: "chapa",
      paymentStatus: "paid",
      orderStatus: "confirmed",
      paymentId: "qr-ref-hidden",
      isQRVerified: false,
    });
    const hidden = await authed(request(app).get("/api/payment/verify-qr").query({ ref: "qr-ref-hidden" }), otherSeller);
    expect(hidden.status).toBe(404);

    const visible = await authed(request(app).get("/api/payment/verify-qr").query({ ref: "qr-ref-hidden" }), assignedSeller);
    expect(visible.status).toBe(200);
    expect(Object.keys(visible.body).sort()).toEqual(["cancelled", "isQRVerified", "items", "orderId", "paid"].sort());
    expect(visible.body.items).toEqual([{ title: "QR Garment", quantity: 2 }]);
    expect(visible.body.orderId).toBe(String(order._id));
  });

  it("uses salePrice and ignores client price and userId", async () => {
    const { store, product, mapping } = await createCatalogFixture();
    const response = await authed(request(app).post("/api/shop/order/create").set(csrf), buyer).send(createOrderBody(
      [{ productId: product._id, storeId: store._id }],
      { userId: String((await createUser("buyer"))._id), cartItems: [{ productId: String(product._id), storeId: String(store._id), quantity: 1, price: 0 }] }
    ));
    expect(response.status).toBe(201);
    expect(response.body.orders[0].userId).toBe(String(buyer._id));
    expect(response.body.orders[0].orderItems[0].price).toBe(80);
    expect(response.body.orders[0].totalAmount).toBe(80);
    expect((await StoreProduct.findById(mapping._id)).quantity).toBe(4);
  });

  it("allows exactly one of two parallel checkouts to reserve the last unit", async () => {
    const { store, product, mapping } = await createCatalogFixture({ stock: 1 });
    const buyerTwo = await createUser("buyer");
    const payload = createOrderBody([{ productId: product._id, storeId: store._id }]);
    const [first, second] = await Promise.all([
      authed(request(app).post("/api/shop/order/create").set(csrf), buyer).send(payload),
      authed(request(app).post("/api/shop/order/create").set(csrf), buyerTwo).send(payload),
    ]);
    expect([first.status, second.status].filter((status) => status === 201)).toHaveLength(1);
    expect([first.status, second.status].filter((status) => status === 409)).toHaveLength(1);
    expect((await StoreProduct.findById(mapping._id)).quantity).toBe(0);
  });

  it("allows only one Chapa checkout to reserve the last unit", async () => {
    const { store, product, mapping } = await createCatalogFixture({ stock: 1 });
    const buyerTwo = await createUser("buyer");
    const payload = createOrderBody([{ productId: product._id, storeId: store._id }], { paymentMethod: "chapa" });
    const [first, second] = await Promise.all([
      authed(request(app).post("/api/shop/order/create").set(csrf), buyer).send(payload),
      authed(request(app).post("/api/shop/order/create").set(csrf), buyerTwo).send(payload),
    ]);
    expect([first.status, second.status].filter((status) => status === 201)).toHaveLength(1);
    expect([first.status, second.status].filter((status) => status === 409)).toHaveLength(1);
    expect((await StoreProduct.findById(mapping._id)).quantity).toBe(0);
  });

  it("rolls back a failed multi-item release and safely retries it", async () => {
    const first = await createCatalogFixture({ stock: 3 });
    const second = await createCatalogFixture({ stock: 4 });
    await StoreProduct.updateOne({ _id: first.mapping._id }, { $inc: { quantity: -1 } });
    await StoreProduct.updateOne({ _id: second.mapping._id }, { $inc: { quantity: -1 } });
    await Product.updateOne({ _id: first.product._id }, { soldCount: 1 });
    await Product.updateOne({ _id: second.product._id }, { soldCount: 1 });
    const order = await Order.create({
      userId: buyer._id, paymentMethod: "chapa", paymentStatus: "pending", orderStatus: "cancelled", stockReleased: false,
      reservedStock: [
        { storeProductId: first.mapping._id, productId: first.product._id, quantity: 1 },
        { storeProductId: second.mapping._id, productId: second.product._id, quantity: 1 },
      ],
    });
    const { releaseOrderStock } = await import("../helpers/order-stock.js");
    const originalUpdate = StoreProduct.updateOne.bind(StoreProduct);
    let updates = 0;
    const spy = vi.spyOn(StoreProduct, "updateOne").mockImplementation(async (...args) => {
      updates += 1;
      if (updates === 2) throw new Error("simulated second-item failure");
      return originalUpdate(...args);
    });
    try {
      await expect(releaseOrderStock(order)).rejects.toThrow("simulated second-item failure");
    } finally {
      spy.mockRestore();
    }
    expect((await StoreProduct.findById(first.mapping._id)).quantity).toBe(2);
    expect((await StoreProduct.findById(second.mapping._id)).quantity).toBe(3);
    expect((await Order.findById(order._id)).stockReleased).toBe(false);

    await releaseOrderStock(order);
    await releaseOrderStock(order);
    expect((await StoreProduct.findById(first.mapping._id)).quantity).toBe(3);
    expect((await StoreProduct.findById(second.mapping._id)).quantity).toBe(4);
    expect((await Order.findById(order._id)).stockReleased).toBe(true);
  });

  it("creates one order per store for a multi-store cart", async () => {
    const sellerOne = await createUser("seller");
    const sellerTwo = await createUser("seller");
    const storeOne = await Store.create({ name: "Store One", createdBy: sellerOne._id, assignedSellers: [sellerOne._id] });
    const storeTwo = await Store.create({ name: "Store Two", createdBy: sellerTwo._id, assignedSellers: [sellerTwo._id] });
    const product = await Product.create({ title: "Multi Store Garment", description: "Description", image: "https://example.test/p.png", category: "women", price: 40, totalStock: 10 });
    await StoreProduct.create([
      { product: product._id, store: storeOne._id, seller: sellerOne._id, quantity: 3 },
      { product: product._id, store: storeTwo._id, seller: sellerTwo._id, quantity: 3 },
    ]);
    const response = await authed(request(app).post("/api/shop/order/create").set(csrf), buyer).send(createOrderBody([
      { productId: product._id, storeId: storeOne._id },
      { productId: product._id, storeId: storeTwo._id },
    ]));
    expect(response.status).toBe(201);
    expect(response.body.orders).toHaveLength(2);
    expect(new Set(response.body.orders.map((order) => String(order.store))).size).toBe(2);
  });

  it("charges a multi-store Chapa checkout once and queues a partial store refund", async () => {
    const first = await createCatalogFixture({ salePrice: 23.45 });
    const second = await createCatalogFixture({ salePrice: 17.3 });
    const checkout = await authed(
      request(app).post("/api/shop/order/create").set(csrf),
      buyer
    ).send(createOrderBody([
      { productId: first.product._id, storeId: first.store._id },
      { productId: second.product._id, storeId: second.store._id },
    ], { paymentMethod: "chapa" }));
    expect(checkout.status).toBe(201);
    expect(checkout.body.orders).toHaveLength(2);

    const [firstOrder, secondOrder] = checkout.body.orders;
    expect(firstOrder.tx_ref).toBe(secondOrder.tx_ref);

    const axios = (await import("axios")).default;
    const initiateSpy = vi.spyOn(axios, "post").mockResolvedValue({ data: { checkout_url: "https://example.test/checkout" } });
    try {
      const initiate = await authed(
        request(app).post("/api/payment/initiate").set(csrf),
        buyer
      ).send({ tx_ref: firstOrder.tx_ref });
      expect(initiate.status).toBe(200);
      expect(initiateSpy).toHaveBeenCalledWith(
        "https://api.chapa.co/v1/transaction/initialize",
        expect.objectContaining({ amount: "40.75", tx_ref: firstOrder.tx_ref }),
        expect.any(Object)
      );

      await Order.updateOne(
        { _id: firstOrder._id },
        { $set: { paymentStatus: "paid", orderStatus: "cancelled", needsRefund: true, stockReleased: true } }
      );
      await Order.updateOne(
        { _id: secondOrder._id },
        { $set: { paymentStatus: "paid", orderStatus: "confirmed" } }
      );
      const { upsertRefundForOrder } = await import("../helpers/refunds.js");
      await upsertRefundForOrder(firstOrder._id, "partial multi-store refund");
      const refund = await Refund.findOne({ order: firstOrder._id });
      expect(refund.amount).toBe(2345);
      expect(refund.txRef).toBe(firstOrder.tx_ref);
      expect(await Refund.countDocuments({})).toBe(1);
    } finally {
      initiateSpy.mockRestore();
    }
  });

  it("denies payment verification by a different buyer", async () => {
    const order = await Order.create({ userId: buyer._id, orderItems: [], totalAmount: 5, tx_ref: "owner-only", paymentMethod: "chapa", paymentStatus: "pending" });
    const other = await createUser("buyer");
    const response = await authed(request(app).post("/api/payment/verify").set(csrf), other).send({ reference: order.tx_ref });
    expect(response.status).toBe(403);
  });

  it("rejects an underpaid Chapa verification", async () => {
    const order = await Order.create({ userId: buyer._id, orderItems: [], totalAmount: 10, tx_ref: "underpaid", paymentMethod: "chapa", paymentStatus: "pending" });
    const axios = (await import("axios")).default;
    const spy = vi.spyOn(axios, "get").mockResolvedValue({ data: { status: "success", data: { status: "success", amount: 9, currency: "ETB" } } });
    try {
      const response = await authed(request(app).post("/api/payment/verify").set(csrf), buyer).send({ reference: order.tx_ref });
      expect(response.status).toBe(400);
      expect((await Order.findById(order._id)).paymentStatus).toBe("pending");
    } finally {
      spy.mockRestore();
    }
  });

  it("makes double payment verification idempotent", async () => {
    const order = await Order.create({ userId: buyer._id, orderItems: [], totalAmount: 10, tx_ref: "idempotent", paymentMethod: "chapa", paymentStatus: "pending", orderStatus: "pending" });
    const axios = (await import("axios")).default;
    const spy = vi.spyOn(axios, "get").mockResolvedValue({ data: { status: "success", data: { status: "success", amount: 10, currency: "ETB" } } });
    try {
      const call = () => authed(request(app).post("/api/payment/verify").set(csrf), buyer).send({ reference: order.tx_ref });
      expect((await call()).status).toBe(200);
      expect((await call()).status).toBe(200);
      const settled = await Order.findById(order._id);
      expect(settled.paymentStatus).toBe("paid");
      expect(settled.orderStatus).toBe("confirmed");
    } finally {
      spy.mockRestore();
    }
  });

  it("rejects a Chapa webhook with a bad signature", async () => {
    const response = await request(app).post("/api/payment/webhook").set("Content-Type", "application/json").set("x-chapa-signature", "bad-signature").send(JSON.stringify({ tx_ref: "bad" }));
    expect(response.status).toBe(401);
  });

  it("acknowledges a signed webhook with an underpaid amount without settling it", async () => {
    const order = await Order.create({ userId: buyer._id, orderItems: [], totalAmount: 10, tx_ref: "signed-underpaid", paymentMethod: "chapa", paymentStatus: "pending", orderStatus: "pending" });
    const axios = (await import("axios")).default;
    const spy = vi.spyOn(axios, "get").mockResolvedValue({ data: { status: "success", data: { status: "success", amount: 9.99, currency: "ETB" } } });
    const rawBody = JSON.stringify({ tx_ref: order.tx_ref });
    const signature = crypto.createHmac("sha256", process.env.CHAPA_WEBHOOK_SECRET).update(rawBody).digest("hex");
    try {
      const response = await request(app).post("/api/payment/webhook").set("Content-Type", "application/json").set("x-chapa-signature", signature).send(rawBody);
      expect(response.status).toBe(200);
      expect((await Order.findById(order._id)).paymentStatus).toBe("pending");
    } finally {
      spy.mockRestore();
    }
  });

  it("queues refunds idempotently and completes one only once", async () => {
    const accountant = await createUser("accountant");
    const order = await Order.create({ userId: buyer._id, orderItems: [], totalAmount: 23.45, tx_ref: "manual-refund", paymentMethod: "chapa", paymentStatus: "paid", orderStatus: "cancelled", needsRefund: true, stockReleased: true, cancelReason: "cancelled after payment" });
    const { upsertRefundForOrder } = await import("../helpers/refunds.js");
    await upsertRefundForOrder(order, order.cancelReason);
    await upsertRefundForOrder(order, order.cancelReason);
    expect(await Refund.countDocuments({ order: order._id })).toBe(1);

    const due = await authed(request(app).get("/api/accountant/refunds?status=due&page=1&limit=5"), accountant);
    expect(due.status).toBe(200);
    expect(due.body.total).toBe(1);
    expect(due.body.data[0].amount).toBe(2345);
    expect(due.body.data[0].txRef).toBe("manual-refund");
    const stats = await authed(request(app).get("/api/accountant/stats"), accountant);
    expect(stats.body.stats.refundsDue).toBe(1);
    expect(stats.body.stats.totalRevenue).toBe(0);

    const complete = () => authed(request(app).post(`/api/accountant/refunds/${due.body.data[0]._id}/complete`).set(csrf), accountant).send({ providerReference: "CHAPA-REFUND-001", note: "Refund submitted in dashboard" });
    expect((await complete()).status).toBe(200);
    expect((await complete()).status).toBe(409);
    const refund = await Refund.findOne({ order: order._id });
    const updatedOrder = await Order.findById(order._id);
    expect(refund.status).toBe("refunded");
    expect(refund.providerReference).toBe("CHAPA-REFUND-001");
    expect(String(refund.refundedBy)).toBe(String(accountant._id));
    expect(updatedOrder.needsRefund).toBe(false);
    expect(updatedOrder.paymentStatus).toBe("refunded");
  });

  it("does not let a user read another user's order", async () => {
    const other = await createUser("buyer");
    const order = await Order.create({ userId: other._id, orderItems: [], totalAmount: 1 });
    const response = await authed(request(app).get(`/api/shop/order/details/${order._id}`), buyer);
    expect(response.status).toBe(403);
  });

  it("does not expose another user's cart through the userId URL parameter", async () => {
    const other = await createUser("buyer");
    const { store, product, seller } = await createCatalogFixture();
    await Cart.create({ userId: other._id, items: [{ productId: product._id, storeId: store._id, sellerId: seller._id, quantity: 1 }] });
    const response = await authed(request(app).get(`/api/shop/cart/get/${other._id}`), buyer);
    expect(response.status).toBe(404);
    expect(response.body.data).toBeUndefined();
  });

  it("does not expose another user's addresses through the userId URL parameter", async () => {
    const other = await createUser("buyer");
    await Address.create({ userId: String(other._id), address: "Private address", city: "Addis", phone: "0911000000" });
    const response = await authed(request(app).get(`/api/shop/address/get/${other._id}`), buyer);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });
});

describe("store and seller product mass assignment", () => {
  it("ignores createdBy and assignedSellers in a store update body", async () => {
    const keeper = await createUser("store_keeper");
    const seller = await createUser("seller");
    const attacker = await createUser("seller");
    const store = await Store.create({ name: "Original", createdBy: keeper._id, assignedSellers: [seller._id] });
    const response = await authed(request(app).put(`/api/storekeeper/stores/${store._id}`).set(csrf), keeper).send({ name: "Updated", createdBy: attacker._id, assignedSellers: [attacker._id] });
    expect(response.status).toBe(200);
    const updated = await Store.findById(store._id);
    expect(String(updated.createdBy)).toBe(String(keeper._id));
    expect(updated.assignedSellers.map(String)).toEqual([String(seller._id)]);
    expect(updated.name).toBe("Updated");
  });

  it("ignores stock and ownership fields in seller product creation", async () => {
    const seller = await createUser("seller");
    const attacker = await createUser("seller");
    const store = await Store.create({ name: "Assigned Store", createdBy: attacker._id, assignedSellers: [seller._id] });
    const response = await authed(request(app).post("/api/seller/products").set(csrf), seller).send({
      title: "Seller garment", description: "Description", image: "https://example.test/seller.png", category: "kids", price: 25,
      totalStock: 900, soldCount: 400, isActive: false, seller: attacker._id, storeId: String(store._id), quantity: 2,
    });
    expect(response.status).toBe(201);
    const created = await Product.findById(response.body.data._id);
    expect(String(created.seller)).toBe(String(seller._id));
    expect(created.totalStock).toBe(0);
    expect(created.soldCount).toBe(0);
    expect(created.isActive).toBe(true);
    const mapping = await StoreProduct.findOne({ product: created._id });
    expect(mapping.quantity).toBe(2);
    expect(String(mapping.seller)).toBe(String(seller._id));
  });
});

describe("contact messages, store coordinates, and wishlist", () => {
  it("limits public contact submissions to five per IP in fifteen minutes", async () => {
    const statuses = [];
    for (let index = 0; index < 6; index += 1) {
      const response = await request(app)
        .post("/api/shop/contact")
        .set({ ...csrf, "X-Forwarded-For": "192.0.2.10" })
        .send({
          name: "Customer",
          email: "invalid",
          subject: `Question ${index}`,
          message: "A question.",
        });
      statuses.push(response.status);
    }

    expect(statuses).toEqual([400, 400, 400, 400, 400, 429]);
  });

  it("delivers contact submissions to admin and factory manager inboxes only", async () => {
    const submission = await request(app).post("/api/shop/contact").set(csrf).send({
      name: "Customer",
      email: "customer@example.com",
      subject: "Store hours",
      message: "What time do you close?",
    });
    expect(submission.status).toBe(201);
    expect(await ContactMessage.countDocuments({})).toBe(1);
    const invalidSubmission = await request(app).post("/api/shop/contact").set(csrf).send({
      name: "Customer",
      email: "not-an-email",
      subject: "Invalid",
      message: "Should not be stored.",
    });
    expect(invalidSubmission.status).toBe(400);
    expect(await ContactMessage.countDocuments({})).toBe(1);

    const buyerInbox = await authed(request(app).get("/api/shop/contact/inbox"), buyer);
    expect(buyerInbox.status).toBe(403);

    const admin = await createUser("admin");
    const factman = await createUser("factman");
    const adminInbox = await authed(request(app).get("/api/shop/contact/inbox"), admin);
    const factmanInbox = await authed(request(app).get("/api/shop/contact/inbox"), factman);
    expect(adminInbox.status).toBe(200);
    expect(factmanInbox.status).toBe(200);
    expect(adminInbox.body.messages[0].email).toBe("customer@example.com");
    expect(factmanInbox.body.messages[0].message).toBe("What time do you close?");

    const resolved = await authed(
      request(app).patch(`/api/shop/contact/inbox/${submission.body.contactMessageId}`).set(csrf),
      admin
    ).send({ status: "resolved" });
    expect(resolved.status).toBe(200);
    expect((await ContactMessage.findById(submission.body.contactMessageId)).status).toBe("resolved");
  });

  it("stores precise store coordinates and returns them for public maps", async () => {
    const storeKeeper = await createUser("store_keeper");
    const created = await authed(request(app).post("/api/storekeeper/stores/").set(csrf), storeKeeper)
      .send({ name: "Map Store", location: "Gondar", coordinates: { lat: 12.6, lng: 37.47 }, assignedSellers: [] });
    expect(created.status).toBe(201);

    const publicStores = await request(app).get("/api/shop/stores");
    expect(publicStores.body.stores[0].coordinates).toEqual({ lat: 12.6, lng: 37.47 });
    const order = await Order.create({ userId: buyer._id, store: created.body.store._id, orderItems: [] });
    const orderDetails = await authed(
      request(app).get(`/api/shop/order/details/${order._id}`),
      buyer
    );
    expect(orderDetails.body.data.storeLocation.coordinates).toEqual({ lat: 12.6, lng: 37.47 });

    const invalidUpdate = await authed(
      request(app).put(`/api/storekeeper/stores/${created.body.store._id}`).set(csrf),
      storeKeeper
    ).send({ coordinates: { lat: 91, lng: 37 } });
    expect(invalidUpdate.status).toBe(400);
  });

  it("keeps wishlist items private to the buyer and supports add/remove", async () => {
    const { product } = await createCatalogFixture();
    const addPath = `/api/shop/wishlist/${product._id}`;
    const added = await authed(request(app).post(addPath).set(csrf), buyer).send({});
    expect(added.status).toBe(200);
    await authed(request(app).post(addPath).set(csrf), buyer).send({});

    const wishlist = await authed(request(app).get("/api/shop/wishlist"), buyer);
    expect(wishlist.status).toBe(200);
    expect(wishlist.body.products.map((item) => item._id)).toEqual([String(product._id)]);

    const otherBuyer = await createUser("buyer");
    const privateWishlist = await authed(request(app).get("/api/shop/wishlist"), otherBuyer);
    expect(privateWishlist.body.products).toEqual([]);
    const forbiddenRole = await authed(request(app).get("/api/shop/wishlist"), await createUser("seller"));
    expect(forbiddenRole.status).toBe(403);

    const removed = await authed(request(app).delete(addPath).set(csrf), buyer);
    expect(removed.status).toBe(200);
    expect(removed.body.products).toEqual([]);
  });
});

describe("product form validation and request ownership", () => {
  it("allows an empty optional sale price and explains invalid sale prices", async () => {
    const factman = await createUser("factman");
    const productBody = {
      image: "https://example.test/garment.png",
      title: "Factory garment",
      description: "Test description",
      category: "men",
      brand: "ABAY",
      price: 100,
      totalStock: 10,
    };

    const invalid = await authed(
      request(app).post("/api/factman/products/add").set(csrf),
      factman
    ).send({ ...productBody, salePrice: 120 });
    expect(invalid.status).toBe(400);
    expect(invalid.body.message).toBe(
      "Sale price must be less than the regular price."
    );

    const optional = await authed(
      request(app).post("/api/factman/products/add").set(csrf),
      factman
    ).send({ ...productBody, salePrice: "" });
    expect(optional.status).toBe(201);
    expect(optional.body.data.salePrice).toBeUndefined();
  });

  it("uses a seller's assigned store when their user record has no store reference", async () => {
    const seller = await createUser("seller");
    const store = await Store.create({
      name: "Assigned Store",
      assignedSellers: [seller._id],
    });
    const product = await Product.create({
      title: "Requested garment",
      description: "Test description",
      image: "https://example.test/garment.png",
      category: "men",
      price: 100,
      totalStock: 10,
    });

    const response = await authed(
      request(app).post("/api/product-requests/request").set(csrf),
      seller
    ).send({ productId: String(product._id), quantity: 2 });

    expect(response.status).toBe(201);
    expect(String(response.body.request.store)).toBe(String(store._id));
    expect(String(response.body.request.seller)).toBe(String(seller._id));
  });

  it("includes buyer roles so bulk requests are grouped separately from seller requests", async () => {
    const storeKeeper = await createUser("store_keeper");
    const product = await Product.create({
      title: "Bulk garment",
      description: "Test description",
      image: "https://example.test/garment.png",
      category: "men",
      price: 100,
      totalStock: 10,
    });
    await ProductRequest.create({
      product: product._id,
      quantity: 10,
      isBulk: true,
      requestedBy: buyer._id,
    });

    const response = await authed(
      request(app).get("/api/product-requests?page=1&limit=20"),
      storeKeeper
    );

    expect(response.status).toBe(200);
    expect(response.body.requests[0].isBulk).toBe(true);
    expect(response.body.requests[0].requestedBy.role).toBe("buyer");
  });
});

describe("store availability on product endpoints", () => {
  it("returns per-store availability with store names in product details", async () => {
    const { product, store } = await createCatalogFixture({ stock: 7 });

    const response = await request(app).get(`/api/shop/products/get/${product._id}`);

    expect(response.status).toBe(200);
    expect(response.body.data.availability).toHaveLength(1);
    expect(response.body.data.availability[0]).toMatchObject({
      storeId: String(store._id),
      storeName: store.name,
      quantity: 7,
    });
  });

  it("omits stores with no stock from availability", async () => {
    const { product } = await createCatalogFixture({ stock: 0 });

    const response = await request(app).get(`/api/shop/products/get/${product._id}`);

    expect(response.status).toBe(200);
    expect(response.body.data.availability).toEqual([]);
  });

  it("adds storeStock and storeCount to the product list", async () => {
    const { product } = await createCatalogFixture({ stock: 4 });

    const response = await request(app).get("/api/shop/products/get");

    expect(response.status).toBe(200);
    const listed = response.body.data.find((p) => String(p._id) === String(product._id));
    expect(listed.storeStock).toBe(4);
    expect(listed.storeCount).toBe(1);
  });

  it("rejects a malformed product id", async () => {
    const response = await request(app).get("/api/shop/products/get/not-an-id");
    expect(response.status).toBe(400);
  });
});
