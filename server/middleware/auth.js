import jwt from "jsonwebtoken";
import User from "../models/User.js";

const getTokenTtl = () => process.env.JWT_EXPIRES_IN || "7d";

export const parseTokenTtlMs = (value = getTokenTtl()) => {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value * 1000;
  const match = String(value).trim().match(/^(\d+(?:\.\d+)?)\s*(milliseconds?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i);
  if (!match) throw new Error("JWT_EXPIRES_IN must be a positive duration such as 15m or 7d");
  const amount = Number(match[1]);
  const unit = (match[2] || "ms").toLowerCase();
  const multiplier = unit.startsWith("ms") || unit.startsWith("millisecond") ? 1
    : ["s", "sec", "second"].some((prefix) => unit.startsWith(prefix)) ? 1000
      : ["m", "min", "minute"].some((prefix) => unit.startsWith(prefix)) ? 60_000
        : ["h", "hr", "hour"].some((prefix) => unit.startsWith(prefix)) ? 3_600_000
          : unit.startsWith("d") ? 86_400_000
            : unit.startsWith("w") ? 604_800_000
              : 31_557_600_000;
  const duration = amount * multiplier;
  if (!Number.isFinite(duration) || duration <= 0) throw new Error("JWT_EXPIRES_IN must be positive");
  return duration;
};

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return secret;
};

const usesSecureCookies = (req) =>
  process.env.NODE_ENV === "production" || Boolean(req?.secure);

const firstUrl = (value) => String(value || "").split(",")[0].trim();
const registrableSite = (hostname) => {
  const labels = hostname.toLowerCase().replace(/\.$/, "").split(".");
  if (labels.length <= 2 || labels.at(-1) === "localhost") return labels.join(".");
  const secondLevelSuffixes = new Set([
    "co.uk", "org.uk", "gov.uk", "com.au", "net.au", "co.nz", "com.br", "co.jp",
    "com.cn", "com.tr", "co.ke", "or.ke", "go.ke", "com.et", "co.et", "com.ng",
    "co.za", "co.in", "com.sg", "com.my", "com.ph", "com.mx", "com.ar", "com.tw",
    "co.kr", "com.hk",
  ]);
  const suffix = labels.slice(-2).join(".");
  return secondLevelSuffixes.has(suffix) ? labels.slice(-3).join(".") : suffix;
};

const isCrossSiteClient = (req) => {
  try {
    const clientUrl = new URL(firstUrl(process.env.CLIENT_URLS || process.env.CLIENT_URL));
    const apiUrl = process.env.API_PUBLIC_URL
      ? new URL(process.env.API_PUBLIC_URL)
      : new URL(`${req?.secure ? "https" : "http"}://${req?.get?.("host") || req?.headers?.host || "localhost"}`);
    return clientUrl.protocol !== apiUrl.protocol || registrableSite(clientUrl.hostname) !== registrableSite(apiUrl.hostname);
  } catch {
    return false;
  }
};

const configuredSameSite = () => {
  const value = process.env.COOKIE_SAMESITE?.trim().toLowerCase();
  if (!value) return null;
  if (!["none", "lax", "strict"].includes(value)) {
    throw new Error("COOKIE_SAMESITE must be one of: none, lax, strict");
  }
  return value;
};

const cookiePolicy = (req) => {
  const crossSite = isCrossSiteClient(req);
  const sameSite = configuredSameSite() || (crossSite ? "none" : "lax");
  return { secure: sameSite === "none" || crossSite || usesSecureCookies(req), sameSite };
};

export const getConfiguredCookiePolicy = () => {
  const clientUrl = firstUrl(process.env.CLIENT_URLS || process.env.CLIENT_URL);
  const apiUrl = process.env.API_PUBLIC_URL?.trim();
  if (!clientUrl || !apiUrl) {
    throw new Error("CLIENT_URL or CLIENT_URLS and API_PUBLIC_URL are required in production");
  }
  const parsedClientUrl = new URL(clientUrl);
  const parsedApiUrl = new URL(apiUrl);
  const crossSite =
    parsedClientUrl.protocol !== parsedApiUrl.protocol ||
    registrableSite(parsedClientUrl.hostname) !== registrableSite(parsedApiUrl.hostname);
  const sameSite = configuredSameSite() || (crossSite ? "none" : "lax");
  return {
    sameSite,
    secure: sameSite === "none" || crossSite || process.env.NODE_ENV === "production",
  };
};

export const validatePublicUrlConfiguration = () => {
  const urls = [
    ...(process.env.CLIENT_URL ? [["CLIENT_URL", process.env.CLIENT_URL]] : []),
    ...(process.env.CLIENT_URLS ? process.env.CLIENT_URLS.split(",").map((value) => ["CLIENT_URLS", value]) : []),
    ...(process.env.API_PUBLIC_URL ? [["API_PUBLIC_URL", process.env.API_PUBLIC_URL]] : []),
  ].map(([key, value]) => [key, value.trim()]).filter(([, value]) => value);
  for (const [key, value] of urls) {
    try {
      new URL(value);
    } catch {
      throw new Error(`${key} must contain valid URL values`);
    }
  }
  configuredSameSite();
};

export const signAuthToken = (user) =>
  jwt.sign(
    {
      id: String(user._id),
      tv: Number(user.tokenVersion || 0),
    },
    getSecret(),
    { expiresIn: getTokenTtl() }
  );

export const authCookieOptions = (req) => {
  return {
    httpOnly: true,
    ...cookiePolicy(req),
    maxAge: parseTokenTtlMs(),
    path: "/",
  };
};

export const clearAuthCookieOptions = (req) => {
  return {
    httpOnly: true,
    ...cookiePolicy(req),
    path: "/",
  };
};

/**
 * Verifies the JWT cookie and loads a fresh copy of the user so that
 * role changes, blocks and deletions take effect immediately.
 */
export const requireAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return res.status(401).json({ success: false, message: "Unauthorized user!" });
    }

    const decoded = jwt.verify(token, getSecret());
    const user = await User.findById(decoded.id).select(
      "_id role email userName isBlocked tokenVersion"
    );

    if (!user || decoded.tv !== Number(user.tokenVersion || 0)) {
      return res.status(401).json({ success: false, message: "Unauthorized user!" });
    }

    if (user.isBlocked) {
      return res
        .status(403)
        .json({ success: false, message: "Your account has been blocked." });
    }

    req.user = {
      id: String(user._id),
      _id: String(user._id),
      role: user.role,
      email: user.email,
      userName: user.userName,
    };

    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Unauthorized user!" });
  }
};

/**
 * requireRole("admin") or requireRole("admin", "accountant")
 */
export const requireRole = (...roles) => {
  const allowed = roles.flat();
  return async (req, res, next) => {
    await requireAuth(req, res, () => {
      if (!allowed.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You do not have permission for this action.",
        });
      }
      return next();
    });
  };
};

export default { signAuthToken, requireAuth, requireRole, authCookieOptions };
