import { afterEach, expect, it, vi } from "vitest";
import { sendMail } from "../utils/mailer.js";

afterEach(() => {
  delete process.env.BREVO_API_KEY;
  delete process.env.EMAIL_FROM;
  delete process.env.NODE_ENV;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("prints only recipient and subject in the development mail preview", async () => {
  delete process.env.BREVO_API_KEY;
  delete process.env.EMAIL_FROM;
  process.env.NODE_ENV = "development";
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

  await sendMail({ to: "buyer@example.com", subject: "Reset password", html: "<b>secret token</b>" });

  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0][0]).toContain("to=buyer@example.com; subject=Reset password");
  expect(warn.mock.calls[0][0]).not.toContain("secret token");
});

it("sends mail through Brevo's HTTPS API", async () => {
  process.env.BREVO_API_KEY = "test-api-key";
  process.env.EMAIL_FROM = "verified@example.com";
  const fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: vi.fn().mockResolvedValue({ messageId: "test-message-id" }),
  });
  vi.stubGlobal("fetch", fetch);

  const result = await sendMail({
    to: "buyer@example.com",
    subject: "Reset password",
    html: "<b>secret token</b>",
  });

  expect(fetch).toHaveBeenCalledWith("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": "test-api-key", "content-type": "application/json" },
    body: JSON.stringify({
      sender: { email: "verified@example.com" },
      to: [{ email: "buyer@example.com" }],
      subject: "Reset password",
      htmlContent: "<b>secret token</b>",
    }),
  });
  expect(result).toEqual({ messageId: "test-message-id" });
});

it("reports failed Brevo API responses", async () => {
  process.env.BREVO_API_KEY = "test-api-key";
  process.env.EMAIL_FROM = "verified@example.com";
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));

  await expect(sendMail({
    to: "buyer@example.com",
    subject: "Reset password",
    html: "<b>secret token</b>",
  })).rejects.toThrow("Email provider request failed (401)");
});
