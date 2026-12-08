import { afterEach, expect, it, vi } from "vitest";
import { sendMail } from "../utils/mailer.js";

afterEach(() => {
  delete process.env.EMAIL_USER;
  delete process.env.EMAIL_PASS;
  delete process.env.NODE_ENV;
  vi.restoreAllMocks();
});

it("prints only recipient and subject in the development mail preview", async () => {
  delete process.env.EMAIL_USER;
  delete process.env.EMAIL_PASS;
  process.env.NODE_ENV = "development";
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

  await sendMail({ to: "buyer@example.com", subject: "Reset password", html: "<b>secret token</b>" });

  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0][0]).toContain("to=buyer@example.com; subject=Reset password");
  expect(warn.mock.calls[0][0]).not.toContain("secret token");
});
