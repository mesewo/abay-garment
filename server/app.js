import logger from "./utils/logger.js";
import "./config/env.js";
import { randomUUID } from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import { mountApiRoutes, mountWebhookRoute } from "./routes/index.js";

const app = express();

// Hops between the client and this app: 1 = Render only; 2 = Vercel /api rewrite in front of Render.
const trustProxyHops = Number.parseInt(process.env.TRUST_PROXY_HOPS || "1", 10);
app.set("trust proxy", Number.isInteger(trustProxyHops) && trustProxyHops > 0 ? trustProxyHops : 1);

morgan.token("url", (req) => req.path);
morgan.token("referrer", (req) => {
  const referrer = req.get("referer");
  if (!referrer) return "-";
  try {
    return new URL(referrer).origin;
  } catch {
    return "-";
  }
});
morgan.token("request-id", (req) => req.id || "-");

app.use((req, res, next) => {
  req.id = randomUUID();
  res.setHeader("X-Request-Id", req.id);
  next();
});
app.use(
  morgan(":method :url :status :response-time ms request_id=:request-id", {
    stream: { write: (message) => logger.info(message.trim()) },
  })
);

const parseOrigins = (value) =>
  (value || "")
    .split(",")
    .map((origin) => origin.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, ""))
    .filter(Boolean);

// CLIENT_URL and CLIENT_URLS are merged so one cannot silently hide the other.
const allowedOrigins = [
  ...new Set([
    ...parseOrigins(process.env.CLIENT_URL),
    ...parseOrigins(process.env.CLIENT_URLS),
    ...(parseOrigins(process.env.CLIENT_URL).length || parseOrigins(process.env.CLIENT_URLS).length
      ? []
      : ["http://localhost:5173"]),
  ]),
];
logger.info(`CORS allowed origins: ${allowedOrigins.join(", ")}`);

const warnedOrigins = new Set();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      if (!warnedOrigins.has(origin) && warnedOrigins.size < 20) {
        warnedOrigins.add(origin);
        logger.info(`CORS blocked origin ${origin}. Add it to CLIENT_URL or CLIENT_URLS.`);
      }
      return callback(null, false);
    },
    methods: ["GET", "POST", "DELETE", "PUT", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Cache-Control"],
    credentials: true,
  })
);

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "GET",
  message: { success: false, message: "Too many attempts. Please try again later." },
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many payment attempts. Please try again later." },
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method !== "POST",
  message: { success: false, message: "Too many contact submissions. Please try again later." },
});

const webhookLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

// Keep the raw webhook route before express.json so its HMAC sees exact bytes.
mountWebhookRoute(app, webhookLimiter);
app.use(express.json({ limit: "1mb" }));

app.use("/api", (req, res, next) => {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  if (req.path === "/payment/webhook" || req.path.startsWith("/payment/webhook/")) return next();
  if (req.get("X-Requested-With") !== "XMLHttpRequest") {
    return res.status(403).json({ success: false, message: "Request validation header is required." });
  }
  return next();
});

app.get(["/api/health", "/healthz"], (req, res) => {
  const available = mongoose.connection.readyState === 1;
  return res.status(available ? 200 : 503).json({
    success: available,
    status: available ? "ok" : "unavailable",
    uptime: process.uptime(),
  });
});

mountApiRoutes(app, { authLimiter, paymentLimiter, contactLimiter });

app.use("/api", (req, res) =>
  res.status(404).json({ success: false, message: "Endpoint not found" })
);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  logger.error("Unhandled error:", error);
  return res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === "production" ? "Internal server error" : error.message || "Internal server error",
  });
});

export default app;
