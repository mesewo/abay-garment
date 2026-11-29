import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkStatusChange,
  fromCents,
  isAmountSufficient,
  isOrderPayable,
  isTransientError,
  planPaidOrder,
  sumToCents,
} from "../helpers/payment-rules.js";

const now = new Date("2026-11-29T12:00:00Z");
const minutes = (n) => new Date(now.getTime() + n * 60 * 1000);

const unpaidChapa = (overrides = {}) => ({
  paymentMethod: "chapa",
  paymentStatus: "pending",
  orderStatus: "pending",
  stockReleased: false,
  expiresAt: minutes(10),
  ...overrides,
});

// ---- who may still pay -----------------------------------------------------

test("a fresh unpaid Chapa order can be paid", () => {
  assert.equal(isOrderPayable(unpaidChapa(), now), true);
});

test("an expired, cancelled, released or already paid order cannot be paid", () => {
  assert.equal(isOrderPayable(unpaidChapa({ expiresAt: minutes(-1) }), now), false);
  assert.equal(isOrderPayable(unpaidChapa({ orderStatus: "cancelled" }), now), false);
  assert.equal(isOrderPayable(unpaidChapa({ stockReleased: true }), now), false);
  assert.equal(isOrderPayable(unpaidChapa({ paymentStatus: "paid" }), now), false);
  assert.equal(isOrderPayable(unpaidChapa({ paymentMethod: "cash" }), now), false);
});

// ---- money arrives for an order in some state ------------------------------

test("paid while pending with stock held: just confirm (even past expiry, before the sweep)", () => {
  assert.deepEqual(planPaidOrder({ orderStatus: "pending", stockReleased: false }), {
    action: "confirm",
  });
});

test("paid after the expiry sweep cancelled it: take the stock again", () => {
  assert.deepEqual(
    planPaidOrder({ orderStatus: "cancelled", stockReleased: true, cancelReason: "expired" }),
    { action: "reserve_and_confirm" }
  );
  assert.deepEqual(
    planPaidOrder({ orderStatus: "cancelled", stockReleased: true, cancelReason: "superseded" }),
    { action: "reserve_and_confirm" }
  );
});

test("paid while the sweep is half done (cancelled, stock not yet released): confirm and keep stock", () => {
  assert.deepEqual(
    planPaidOrder({ orderStatus: "cancelled", stockReleased: false, cancelReason: "expired" }),
    { action: "confirm" }
  );
});

test("paid after a person cancelled or rejected it: refund, never resurrect", () => {
  for (const reason of ["seller", "admin", "factman"]) {
    assert.deepEqual(
      planPaidOrder({ orderStatus: "cancelled", stockReleased: true, cancelReason: reason }),
      { action: "refund" }
    );
  }
  assert.deepEqual(planPaidOrder({ orderStatus: "rejected", stockReleased: true }), {
    action: "refund",
  });
});

test("an order that already moved on only gets the payment recorded", () => {
  assert.deepEqual(planPaidOrder({ orderStatus: "inProcess", stockReleased: false }), {
    action: "keep",
  });
});

// ---- status changes by staff -----------------------------------------------

test("unpaid Chapa orders can only be cancelled or rejected", () => {
  const order = unpaidChapa();
  for (const next of ["confirmed", "inProcess", "shipped", "delivered"]) {
    assert.equal(checkStatusChange(order, next).ok, false, next);
  }
  assert.equal(checkStatusChange(order, "cancelled").ok, true);
  assert.equal(checkStatusChange(order, "rejected").ok, true);
});

test("paid orders move forward but not backward", () => {
  const paid = { paymentMethod: "chapa", paymentStatus: "paid", orderStatus: "inProcess" };
  assert.equal(checkStatusChange(paid, "inShipping").ok, true);
  assert.equal(checkStatusChange(paid, "delivered").ok, true);
  assert.equal(checkStatusChange(paid, "pending").ok, false);
  assert.equal(checkStatusChange(paid, "confirmed").ok, false);
});

test("shipped and inShipping are interchangeable", () => {
  const paid = { paymentMethod: "chapa", paymentStatus: "paid", orderStatus: "inShipping" };
  assert.equal(checkStatusChange(paid, "shipped").ok, true);
});

test("finished orders are frozen", () => {
  for (const orderStatus of ["delivered", "completed", "cancelled", "rejected"]) {
    const result = checkStatusChange(
      { paymentMethod: "chapa", paymentStatus: "paid", orderStatus },
      "inProcess"
    );
    assert.equal(result.ok, false, orderStatus);
    assert.equal(result.status, 409);
  }
});

test("setting the same status again is a harmless no-op", () => {
  assert.deepEqual(checkStatusChange({ orderStatus: "inProcess" }, "inProcess"), {
    ok: true,
    noop: true,
  });
});

test("cash orders are not blocked by payment status", () => {
  const cash = { paymentMethod: "cash", paymentStatus: "pending", orderStatus: "pending" };
  assert.equal(checkStatusChange(cash, "inProcess").ok, true);
});

// ---- money maths -----------------------------------------------------------

test("sums in cents so floating point noise cannot appear", () => {
  assert.equal(sumToCents([0.1, 0.2]), 30);
  assert.equal(fromCents(sumToCents([0.1, 0.2])), 0.3);
  assert.equal(fromCents(sumToCents([19.99, 5.01])), 25);
});

test("underpayment is rejected, exact and one cent short are tolerated", () => {
  const total = sumToCents([100]);
  assert.equal(isAmountSufficient("100.00", total), true);
  assert.equal(isAmountSufficient(100.01, total), true);
  assert.equal(isAmountSufficient(99.99, total), true); // one cent tolerance
  assert.equal(isAmountSufficient(99.98, total), false);
  assert.equal(isAmountSufficient("abc", total), false);
  assert.equal(isAmountSufficient(undefined, total), false);
});

// ---- webhook retry policy --------------------------------------------------

test("webhook is retried for network/database/5xx/429 but not for other Chapa errors", () => {
  assert.equal(isTransientError(new Error("ECONNRESET")), true);
  assert.equal(isTransientError({ response: { status: 503 } }), true);
  assert.equal(isTransientError({ response: { status: 429 } }), true);
  assert.equal(isTransientError({ response: { status: 400 } }), false);
  assert.equal(isTransientError({ response: { status: 404 } }), false);
});
