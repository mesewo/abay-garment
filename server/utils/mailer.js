import nodemailer from "nodemailer";

let transporter;

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

const MAILJET_URL = "https://api.mailjet.com/v3.1/send";

const usesMailjet = () =>
  Boolean(process.env.MAILJET_API_KEY && process.env.MAILJET_API_SECRET);

const usesBrevo = () => Boolean(process.env.BREVO_API_KEY);

const isConfigured = () =>
  usesMailjet() || usesBrevo() || Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);

const parseSender = (value) => {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(value || "");
  if (match) {
    const name = match[1].replace(/^"|"$/g, "");
    return { ...(name ? { name } : {}), email: match[2].trim() };
  }
  return { email: (value || "").trim() };
};

// Mailjet HTTPS API (Render free blocks SMTP). EMAIL_FROM must be a sender
// or domain verified in Mailjet.
const sendWithMailjet = async ({ to, subject, html }) => {
  const sender = parseSender(process.env.EMAIL_FROM || process.env.EMAIL_USER);
  if (!sender.email) {
    throw new Error("EMAIL_FROM must be a sender verified in Mailjet");
  }

  const credentials = Buffer.from(
    `${process.env.MAILJET_API_KEY}:${process.env.MAILJET_API_SECRET}`
  ).toString("base64");
  const response = await fetch(MAILJET_URL, {
    method: "POST",
    headers: {
      authorization: `Basic ${credentials}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      Messages: [
        {
          From: { Email: sender.email, ...(sender.name ? { Name: sender.name } : {}) },
          To: [{ Email: to }],
          Subject: subject,
          HTMLPart: html,
        },
      ],
    }),
    signal: AbortSignal.timeout(15000),
  });

  const body = await response.json().catch(() => ({}));
  const message = body?.Messages?.[0];
  if (!response.ok || (message && message.Status !== "success")) {
    const reason =
      message?.Errors?.[0]?.ErrorMessage || body?.ErrorMessage || body?.Message || "";
    throw new Error(`Mailjet API error ${response.status}: ${String(reason).slice(0, 300)}`);
  }
  return body;
};

const sendWithBrevo = async ({ to, subject, html }) => {
  const sender = parseSender(process.env.EMAIL_FROM || process.env.EMAIL_USER);
  if (!sender.email) {
    throw new Error("EMAIL_FROM must be a sender verified in Brevo");
  }

  const response = await fetch(BREVO_URL, {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({ sender, to: [{ email: to }], subject, htmlContent: html }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Brevo API error ${response.status}`);
  }
  return response.json();
};

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporter;
};

/**
 * Sends an email. When email credentials are not configured we only log
 * in development; production fails loudly instead of silently dropping mail.
 */
export const sendMail = async ({ to, subject, html }) => {
  if (!isConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email service is not configured");
    }
    console.warn(`[mailer] Development email preview: to=${to}; subject=${subject}`);
    return { accepted: [] };
  }

  if (usesMailjet()) return sendWithMailjet({ to, subject, html });
  if (usesBrevo()) return sendWithBrevo({ to, subject, html });

  return getTransporter().sendMail({
    to,
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    subject,
    html,
  });
};

export const sendOtpEmail = (to, otp) =>
  sendMail({
    to,
    subject: "Verify your Abay Garment account",
    html: `<p>Your verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in 10 minutes.</p>`,
  });

export default { sendMail, sendOtpEmail };
