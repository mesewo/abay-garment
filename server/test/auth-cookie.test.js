import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  authCookieOptions,
  clearAuthCookieOptions,
} from "../middleware/auth.js";

const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

test("uses secure cross-site cookies for HTTPS requests", () => {
  process.env.NODE_ENV = "development";
  const req = { secure: true };

  assert.equal(authCookieOptions(req).secure, true);
  assert.equal(authCookieOptions(req).sameSite, "none");
  assert.equal(clearAuthCookieOptions(req).secure, true);
  assert.equal(clearAuthCookieOptions(req).sameSite, "none");
});

test("keeps local HTTP development cookies non-secure", () => {
  process.env.NODE_ENV = "development";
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
