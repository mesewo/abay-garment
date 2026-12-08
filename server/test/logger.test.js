import { afterEach, expect, it, vi } from "vitest";
import logger from "../utils/logger.js";

afterEach(() => {
  vi.restoreAllMocks();
});

it("does not serialize sensitive log details", () => {
  const write = vi.spyOn(process.stderr, "write").mockImplementation(() => true);

  logger.error("Payment verification failed:", {
    token: "sensitive-token",
    body: { password: "sensitive-password" },
  });

  expect(write).toHaveBeenCalledOnce();
  expect(write.mock.calls[0][0]).toBe("[ERROR] Payment verification failed:\n");
});

it("logs an error message and only its first three stack frames", () => {
  const write = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  const error = new Error("safe error message");
  error.stack = "Error: safe error message\n at frame one\n at frame two\n at frame three\n at frame four";

  logger.error("Operation failed", error, { request: { body: "private" } });

  expect(write.mock.calls[0][0]).toBe(
    "[ERROR] Operation failed\nsafe error message\n at frame one\n at frame two\n at frame three\n"
  );
  expect(write.mock.calls[0][0]).not.toContain("private");
  expect(write.mock.calls[0][0]).not.toContain("frame four");
});
