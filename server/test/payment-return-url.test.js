import assert from "node:assert/strict";
import { test } from "node:test";
import { buildChapaReturnUrl } from "../routes/payment/payment.js";

test("includes the order transaction reference in Chapa's return URL", () => {
  const result = new URL(
    buildChapaReturnUrl("http://localhost:5173/", "order_test-reference")
  );

  assert.equal(result.origin, "http://localhost:5173");
  assert.equal(result.pathname, "/shop/payment-success");
  assert.deepEqual([...result.searchParams.keys()], ["tx_ref"]);
  assert.equal(result.searchParams.get("tx_ref"), "order_test-reference");
});
