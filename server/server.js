import logger from "./utils/logger.js";
import "./config/env.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import Cart from "./models/Cart.js";
import StoreProduct from "./models/StoreProduct.js";
import app from "./app.js";
import { cancelExpiredChapaOrders } from "./helpers/order-stock.js";
import { notifyAllLowOrOutOfStockProducts } from "./controllers/productRequest-controller.js";
import { getConfiguredCookiePolicy, validatePublicUrlConfiguration } from "./middleware/auth.js";

const PORT = process.env.PORT || 5000;
let shutdownStarted = false;

export const validateEnvironment = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  if (process.env.NODE_ENV === "production") {
    validatePublicUrlConfiguration();
    return getConfiguredCookiePolicy();
  }
  return null;
};

const runStartupChecks = async () => {
  try {
    await Promise.all([Cart.createIndexes(), StoreProduct.createIndexes()]);
  } catch (error) {
    logger.error(
      "Cart/StoreProduct index creation failed. Check for duplicate Cart.userId or StoreProduct(product, store) records:",
      error.message
    );
  }

  try {
    await notifyAllLowOrOutOfStockProducts();
  } catch (error) {
    console.warn("Low-stock notification check skipped:", error.message);
  }

  try {
    await cancelExpiredChapaOrders();
  } catch (error) {
    logger.error("Expired order stock sweep error:", error);
  }
};

export const startServer = async () => {
  const cookiePolicy = validateEnvironment();
  if (cookiePolicy) {
    logger.info(`Production cookie policy: SameSite=${cookiePolicy.sameSite}; Secure=${cookiePolicy.secure}`);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  logger.info("MongoDB connected");
  await runStartupChecks();

  const stockSweep = setInterval(async () => {
    try {
      await cancelExpiredChapaOrders();
    } catch (error) {
      logger.error("Expired order stock sweep error:", error);
    }
  }, 5 * 60 * 1000);
  stockSweep.unref?.();

  const server = app.listen(PORT, () => logger.info(`Server is now running on port ${PORT}`));
  const shutdown = async (signal) => {
    if (shutdownStarted) return;
    shutdownStarted = true;
    logger.info(`${signal} received. Closing server.`);
    clearInterval(stockSweep);
    server.close(async (error) => {
      if (error) logger.error("HTTP server shutdown error:", error);
      try {
        await mongoose.connection.close();
        process.exitCode = error ? 1 : 0;
      } catch (closeError) {
        logger.error("MongoDB shutdown error:", closeError);
        process.exitCode = 1;
      }
    });
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
  return server;
};

process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled promise rejection:", reason);
});

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  startServer().catch((error) => {
    logger.error("Server startup failed:", error);
    process.exitCode = 1;
  });
}
