const isConfigured = () =>
  Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);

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

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { email: process.env.EMAIL_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    throw new Error(`Email provider request failed (${response.status})`);
  }

  return response.json();
};

export const sendOtpEmail = (to, otp) =>
  sendMail({
    to,
    subject: "Verify your Abay Garment account",
    html: `<p>Your verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in 10 minutes.</p>`,
  });

export default { sendMail, sendOtpEmail };
