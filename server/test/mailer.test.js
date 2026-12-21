import { afterEach, expect, it, vi } from "vitest";
import { sendMail } from "../utils/mailer.js";

const nodemailerMocks = vi.hoisted(() => {
  const sendMail = vi.fn().mockResolvedValue({ accepted: ["buyer@example.com"] });
  return {
    sendMail,
    createTransport: vi.fn(() => ({ sendMail })),
  };
});

vi.mock("nodemailer", () => ({
  default: { createTransport: nodemailerMocks.createTransport },
}));

afterEach(() => {
  delete process.env.BREVO_API_KEY;
  delete process.env.MAILJET_API_KEY;
  delete process.env.MAILJET_API_SECRET;
  delete process.env.EMAIL_USER;
  delete process.env.EMAIL_PASS;
  delete process.env.EMAIL_SERVICE;
  delete process.env.EMAIL_FROM;
  delete process.env.NODE_ENV;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  nodemailerMocks.createTransport.mockClear();
  nodemailerMocks.sendMail.mockClear();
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

it("sends mail through Brevo's HTTPS API and parses the sender name", async () => {
  process.env.BREVO_API_KEY = "test-api-key";
  process.env.EMAIL_FROM = "Abay Garment <shop@example.com>";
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
    headers: {
      "api-key": "test-api-key",
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Abay Garment", email: "shop@example.com" },
      to: [{ email: "buyer@example.com" }],
      subject: "Reset password",
      htmlContent: "<b>secret token</b>",
    }),
    signal: expect.any(AbortSignal),
  });
  expect(result).toEqual({ messageId: "test-message-id" });
});

it("reports failed Brevo API responses", async () => {
  process.env.BREVO_API_KEY = "test-api-key";
  process.env.EMAIL_FROM = "verified@example.com";
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: false,
    status: 401,
    text: vi.fn().mockResolvedValue("unauthorized"),
  }));

  await expect(sendMail({
    to: "buyer@example.com",
    subject: "Reset password",
    html: "<b>secret token</b>",
  })).rejects.toThrow("Brevo API error 401");
});

it("uses SMTP when Brevo is not configured", async () => {
  process.env.EMAIL_SERVICE = "gmail";
  process.env.EMAIL_USER = "sender@example.com";
  process.env.EMAIL_PASS = "app-password";
  process.env.EMAIL_FROM = "Abay Garment <sender@example.com>";

  await sendMail({ to: "buyer@example.com", subject: "Hello", html: "<p>Hi</p>" });

  expect(nodemailerMocks.createTransport).toHaveBeenCalledWith({
    service: "gmail",
    auth: { user: "sender@example.com", pass: "app-password" },
  });
  expect(nodemailerMocks.sendMail).toHaveBeenCalledWith({
    to: "buyer@example.com",
    from: "Abay Garment <sender@example.com>",
    subject: "Hello",
    html: "<p>Hi</p>",
  });
});

it("sends mail through Mailjet's HTTPS API with basic auth", async () => {
  process.env.MAILJET_API_KEY = "mj-key";
  process.env.MAILJET_API_SECRET = "mj-secret";
  process.env.EMAIL_FROM = "Abay Garment <shop@example.com>";
  const fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: vi.fn().mockResolvedValue({ Messages: [{ Status: "success" }] }),
  });
  vi.stubGlobal("fetch", fetch);

  await sendMail({ to: "buyer@example.com", subject: "Hello", html: "<p>Hi</p>" });

  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe("https://api.mailjet.com/v3.1/send");
  expect(options.headers.authorization).toBe(
    `Basic ${Buffer.from("mj-key:mj-secret").toString("base64")}`
  );
  expect(JSON.parse(options.body)).toEqual({
    Messages: [
      {
        From: { Email: "shop@example.com", Name: "Abay Garment" },
        To: [{ Email: "buyer@example.com" }],
        Subject: "Hello",
        HTMLPart: "<p>Hi</p>",
      },
    ],
  });
});

it("throws Mailjet's reason when a message is rejected", async () => {
  process.env.MAILJET_API_KEY = "mj-key";
  process.env.MAILJET_API_SECRET = "mj-secret";
  process.env.EMAIL_FROM = "shop@example.com";
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: false,
    status: 400,
    json: vi.fn().mockResolvedValue({
      Messages: [{ Status: "error", Errors: [{ ErrorMessage: "Sender not validated" }] }],
    }),
  }));

  await expect(
    sendMail({ to: "a@b.com", subject: "x", html: "y" })
  ).rejects.toThrow("Mailjet API error 400: Sender not validated");
});
