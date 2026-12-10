import express from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";

import authRouter from "./auth/auth-routes.js";
import adminProductsRouter from "./admin/products-routes.js";
import adminOrderRouter from "./admin/orders-routes.js";
import adminDashboardRoutes from "./admin/dashboard-routes.js";
import adminUsersRouter from "./admin/users-routes.js";
import adminReportsRouter from "./admin/reports-routes.js";
import adminFeedbackRouter from "./admin/feedback-routes.js";
import adminSettingsRouter from "./admin/settings-routes.js";
import adminFeaturesRouter from "./admin/features-routes.js";
import accountantRoutes from "./admin/accountant-routes.js";

import shopProductsRouter from "./shop/products-routes.js";
import shopCartRouter from "./shop/cart-routes.js";
import shopAddressRouter from "./shop/address-routes.js";
import shopOrderRouter from "./shop/order-routes.js";
import shopSearchRouter from "./shop/search-routes.js";
import bulkCartRoutes from "./shop/bulk-cart-routes.js";
import shopFeedbackRouter from "./shop/feedback-routes.js";
import shopStoreRouter from "./shop/store-routes.js";
import shopUserRouter from "./shop/user-routes.js";
import shopContactRouter from "./shop/contact-routes.js";
import shopWishlistRouter from "./shop/wishlist-routes.js";

import factmanDashboardRouter from "./factman/dashboard-routes.js";
import factmanProductsRouter from "./factman/products-routes.js";
import factmanOrdersRouter from "./factman/orders-routes.js";
import factmanUsersRouter from "./factman/users-routes.js";
import factmanReportsRouter from "./factman/reports-routes.js";
import factmanFeedbackRouter from "./factman/feedback-routes.js";
import factmanSettingsRouter from "./factman/settings-routes.js";
import factmanFeaturesRouter from "./factman/features-routes.js";

import sellerProductsRouter from "./seller/products-routes.js";
import sellerOrdersRouter from "./seller/orders-routes.js";
import sellerDashboardRouter from "./seller/dashboard-routes.js";
import sellerReportRoutes from "./seller/reports-routes.js";
import sellerStoreRoutes from "./seller/store-routes.js";
import sellerRequestsRoutes from "./seller/requests-routes.js";
import sellerSettingRoutes from "./seller/settings-routes.js";

import storeKeeperStoreRoutes from "./store-keeper/store-routes.js";
import storeKeeperUserRoutes from "./store-keeper/user-routes.js";
import storekeeperDashboardRoutes from "./store-keeper/dashboard-routes.js";
import storeKeeperInventoryRoutes from "./store-keeper/inventory-routes.js";
import storeKeeperReportRoutes from "./store-keeper/report-routes.js";
import storeKeeperSettingsRoutes from "./store-keeper/settings-routes.js";

import commonFeatureRouter from "./common/feature-routes.js";
import productRequestRoutes from "./productRequest-routes.js";
import notificationsRouter from "./notifications.js";
import paymentRoutes from "./payment/payment.js";
import verifyQRRoutes from "./payment/verifyQr.js";
import paymentVerifyRoutes, { webhookRouter } from "./payment/paymentVerify.js";

export const mountWebhookRoute = (app, webhookLimiter) => {
  app.use(
    "/api/payment/webhook",
    webhookLimiter,
    express.raw({ type: "application/json", limit: "1mb" }),
    webhookRouter
  );
};

export const mountApiRoutes = (app, { authLimiter, paymentLimiter, contactLimiter }) => {
  // Public routes
  app.use("/api/auth", authLimiter, authRouter);
  app.use("/api/shop/products", shopProductsRouter);
  app.use("/api/shop/search", shopSearchRouter);
  app.use("/api/shop/stores", shopStoreRouter);
  app.use("/api/shop/feedback", shopFeedbackRouter);
  app.use("/api/shop/contact", contactLimiter, shopContactRouter);
  app.use("/api/common/feature", commonFeatureRouter);

  // Authenticated shoppers
  app.use("/api/shop/cart", requireAuth, requireRole("buyer"), shopCartRouter);
  app.use("/api/shop/bulk-cart", requireAuth, requireRole("buyer"), bulkCartRoutes);
  app.use("/api/shop/address", requireAuth, requireRole("buyer"), shopAddressRouter);
  app.use("/api/shop/order", requireAuth, shopOrderRouter);
  app.use("/api/shop/users", requireAuth, shopUserRouter);
  app.use("/api/shop/wishlist", requireAuth, requireRole("buyer"), shopWishlistRouter);

  // Admin (accountant subrouter comes first to preserve its admin-only route).
  app.use("/api/admin/accountant", requireRole("admin"), accountantRoutes);
  app.use("/api/admin", requireRole("admin"), adminDashboardRoutes);
  app.use("/api/admin/products", requireRole("admin"), adminProductsRouter);
  app.use("/api/admin/orders", requireRole("admin"), adminOrderRouter);
  app.use("/api/admin/users", requireRole("admin"), adminUsersRouter);
  app.use("/api/admin/reports", requireRole("admin"), adminReportsRouter);
  app.use("/api/admin/feedback", requireRole("admin"), adminFeedbackRouter);
  app.use("/api/admin/settings", requireRole("admin"), adminSettingsRouter);
  app.use("/api/admin/features", requireRole("admin"), adminFeaturesRouter);

  // Accountant
  app.use("/api/accountant", requireRole("accountant", "admin"), accountantRoutes);

  // Factory manager
  app.use("/api/factman/products", requireRole("factman"), factmanProductsRouter);
  app.use("/api/factman/orders", requireRole("factman"), factmanOrdersRouter);
  app.use("/api/factman/users", requireRole("factman"), factmanUsersRouter);
  app.use("/api/factman/reports", requireRole("factman"), factmanReportsRouter);
  app.use("/api/factman/feedback", requireRole("factman"), factmanFeedbackRouter);
  app.use("/api/factman/settings", requireRole("factman"), factmanSettingsRouter);
  app.use("/api/factman/features", requireRole("factman"), factmanFeaturesRouter);
  app.use("/api/factman", requireRole("factman"), factmanDashboardRouter);

  // Seller
  app.use("/api/seller/products", requireRole("seller"), sellerProductsRouter);
  app.use("/api/seller/stores", requireRole("seller"), sellerStoreRoutes);
  app.use("/api/seller/reports", requireRole("seller"), sellerReportRoutes);
  app.use("/api/seller/orders", requireRole("seller"), sellerOrdersRouter);
  app.use("/api/seller/settings", requireRole("seller"), sellerSettingRoutes);
  app.use("/api/seller", requireRole("seller"), sellerDashboardRouter);
  app.use("/api/seller", requireRole("seller"), sellerRequestsRoutes);

  // Store keeper
  app.use("/api/storekeeper/stores", requireRole("store_keeper"), storeKeeperStoreRoutes);
  app.use("/api/storekeeper/users", requireRole("store_keeper"), storeKeeperUserRoutes);
  app.use("/api/storekeeper/inventory", requireRole("store_keeper"), storeKeeperInventoryRoutes);
  app.use("/api/storekeeper/reports", requireRole("store_keeper"), storeKeeperReportRoutes);
  app.use("/api/storekeeper/settings", requireRole("store_keeper"), storeKeeperSettingsRoutes);
  app.use("/api/storekeeper", requireRole("store_keeper"), storekeeperDashboardRoutes);

  // Shared self-guarded routes
  app.use("/api/product-requests", productRequestRoutes);
  app.use("/api/notifications", requireAuth, notificationsRouter);

  // Payments
  app.use("/api/payment/verify-qr", verifyQRRoutes);
  app.use("/api/payment", paymentLimiter, paymentRoutes);
  app.use("/api/payment", paymentLimiter, paymentVerifyRoutes);
};

export default { mountWebhookRoute, mountApiRoutes };
