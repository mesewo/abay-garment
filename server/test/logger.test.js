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
