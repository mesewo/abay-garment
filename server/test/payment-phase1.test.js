import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFile } from "node:fs/promises";
import express from "express";
import { webhookRouter } from "../routes/payment/paymentVerify.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

const withWebhookServer = async (run, { rawParser = true } = {}) => {
  const prior = {
    webhook: process.env.CHAPA_WEBHOOK_SECRET,
    key: process.env.CHAPA_SECRET_KEY,
  };
  process.env.CHAPA_WEBHOOK_SECRET = "test-secret";
  const app = express();
  app.use(
    "/api/payment/webhook",
    rawParser ? express.raw({ type: "application/json" }) : express.json(),
    webhookRouter
  );
  const server = app.listen(0);
  try {
    const { port } = server.address();
    await run(`http://127.0.0.1:${port}/api/payment/webhook`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (prior.webhook === undefined) delete process.env.CHAPA_WEBHOOK_SECRET;
    else process.env.CHAPA_WEBHOOK_SECRET = prior.webhook;
    if (prior.key === undefined) delete process.env.CHAPA_SECRET_KEY;
    else process.env.CHAPA_SECRET_KEY = prior.key;
  }
};

const post = (url, body, headers = {}) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });

test("webhook rejects an unsigned request", async () => {
  await withWebhookServer(async (url) => {
    const response = await post(url, JSON.stringify({ tx_ref: "x" }));
    assert.equal(response.status, 401);
  });
});

test("webhook rejects a wrong signature", async () => {
  await withWebhookServer(async (url) => {
    const body = JSON.stringify({ tx_ref: "x" });
    const wrong = crypto.createHmac("sha256", "other-secret").update(body).digest("hex");
    const response = await post(url, body, { "x-chapa-signature": wrong });
    assert.equal(response.status, 401);
  });
});

test("webhook with a valid signature but no reference is acknowledged without work", async () => {
  await withWebhookServer(async (url) => {
    const body = JSON.stringify({ hello: "world" });
    const signature = crypto.createHmac("sha256", "test-secret").update(body).digest("hex");
    const response = await post(url, body, { "x-chapa-signature": signature });
    assert.equal(response.status, 200);
  });
});

test("webhook refuses malformed JSON", async () => {
  await withWebhookServer(async (url) => {
    const response = await post(url, "{not json");
    assert.equal(response.status, 400);
  });
});

test("webhook answers 400 when the body was already parsed (mount-order mistake)", async () => {
  await withWebhookServer(
    async (url) => {
      const response = await post(url, JSON.stringify({ tx_ref: "x" }));
      assert.equal(response.status, 400);
    },
    { rawParser: false }
  );
});

test("the unsigned GET callback without a reference does nothing", async () => {
  await withWebhookServer(async (url) => {
    const response = await fetch(url);
    assert.equal(response.status, 200);
  });
});

test("server.js mounts the raw-body webhook before express.json and rate limits it", async () => {
  const serverSource = await read("../server.js");
  const rawAt = serverSource.indexOf('express.raw({ type: "application/json"');
  const jsonAt = serverSource.indexOf("app.use(express.json");
  assert.ok(rawAt > -1 && jsonAt > -1 && rawAt < jsonAt);
  assert.match(
    serverSource,
    /app\.use\("\/api\/payment\/webhook", webhookLimiter, express\.raw[^\n]*webhookRouter\)/
  );
});
