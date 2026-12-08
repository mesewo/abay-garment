import assert from "node:assert/strict";
import { afterEach, test } from "vitest";
import {
  authCookieOptions,
  clearAuthCookieOptions,
  getConfiguredCookiePolicy,
  validatePublicUrlConfiguration,
} from "../middleware/auth.js";

const originalNodeEnv = process.env.NODE_ENV;
const originalClientUrl = process.env.CLIENT_URL;
const originalApiUrl = process.env.API_PUBLIC_URL;
const originalTtl = process.env.JWT_EXPIRES_IN;
const originalCookieSameSite = process.env.COOKIE_SAMESITE;
const originalClientUrls = process.env.CLIENT_URLS;

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
  if (originalClientUrl === undefined) delete process.env.CLIENT_URL;
  else process.env.CLIENT_URL = originalClientUrl;
  if (originalApiUrl === undefined) delete process.env.API_PUBLIC_URL;
  else process.env.API_PUBLIC_URL = originalApiUrl;
  if (originalTtl === undefined) delete process.env.JWT_EXPIRES_IN;
  else process.env.JWT_EXPIRES_IN = originalTtl;
  if (originalCookieSameSite === undefined) delete process.env.COOKIE_SAMESITE;
  else process.env.COOKIE_SAMESITE = originalCookieSameSite;
  if (originalClientUrls === undefined) delete process.env.CLIENT_URLS;
  else process.env.CLIENT_URLS = originalClientUrls;
});

test("uses secure cross-site cookies when client and API sites differ", () => {
  process.env.NODE_ENV = "development";
  process.env.CLIENT_URL = "https://shop.example.com";
  process.env.API_PUBLIC_URL = "https://api.other-example.com";
  const req = { secure: true };

  assert.equal(authCookieOptions(req).secure, true);
  assert.equal(authCookieOptions(req).sameSite, "none");
  assert.equal(clearAuthCookieOptions(req).secure, true);
  assert.equal(clearAuthCookieOptions(req).sameSite, "none");
});

test("uses lax cookies for same-site subdomains and derives max age from JWT expiry", () => {
  process.env.NODE_ENV = "production";
  process.env.CLIENT_URL = "https://shop.example.com";
  process.env.API_PUBLIC_URL = "https://api.example.com";
  process.env.JWT_EXPIRES_IN = "2h";

  assert.equal(authCookieOptions({ secure: true }).secure, true);
  assert.equal(authCookieOptions({ secure: true }).sameSite, "lax");
  assert.equal(authCookieOptions({ secure: true }).maxAge, 2 * 60 * 60 * 1000);
});

test("keeps local HTTP development cookies non-secure", () => {
  process.env.NODE_ENV = "development";
  process.env.CLIENT_URL = "http://localhost:5173";
  process.env.API_PUBLIC_URL = "http://localhost:5000";
  const req = { secure: false };

  assert.equal(authCookieOptions(req).secure, false);
  assert.equal(authCookieOptions(req).sameSite, "lax");
  assert.equal(clearAuthCookieOptions(req).secure, false);
  assert.equal(clearAuthCookieOptions(req).sameSite, "lax");
});

test("keeps cookies secure in production behind an HTTP proxy", () => {
  process.env.NODE_ENV = "production";

  assert.equal(authCookieOptions({ secure: false }).secure, true);
  assert.equal(clearAuthCookieOptions({ secure: false }).secure, true);
});

test.each(["none", "lax", "strict"]) ("honors explicit COOKIE_SAMESITE=%s", (sameSite) => {
  process.env.NODE_ENV = "production";
  process.env.CLIENT_URL = "https://shop.example.com";
  process.env.API_PUBLIC_URL = "https://api.other-example.net";
  process.env.COOKIE_SAMESITE = sameSite;

  assert.equal(authCookieOptions({ secure: false }).sameSite, sameSite);
  assert.equal(authCookieOptions({ secure: false }).secure, true);
  assert.deepEqual(getConfiguredCookiePolicy(), { sameSite, secure: true });
});

test("validates all configured public URL values without logging their contents", () => {
  process.env.CLIENT_URL = "https://shop.example.com";
  process.env.CLIENT_URLS = "https://preview.example.com,not-a-url";
  process.env.API_PUBLIC_URL = "https://api.example.com";

  assert.throws(validatePublicUrlConfiguration, /CLIENT_URLS must contain valid URL values/);
});
