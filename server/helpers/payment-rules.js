// Pure decision logic for the order / payment / stock lifecycle.
// No database or network access here so every rule can be unit tested.

export const CLOSING_STATUSES = ["cancelled", "rejected"];
export const TERMINAL_STATUSES = ["delivered", "completed", "cancelled", "rejected"];

// Orders that were cancelled by the system (not by a person) while the buyer
// was still paying. If the money arrives afterwards we try to give the order
// back its stock instead of refunding straight away.
export const AUTO_RECOVERABLE_CANCEL_REASONS = ["expired", "superseded"];

// Forward-only progress. Statuses with the same rank are interchangeable.
const STATUS_RANK = {
  pending: 0,
  approved: 1,
  confirmed: 1,
  inProcess: 2,
  inShipping: 3,
  shipped: 3,
  delivered: 4,
  completed: 4,
};

const rankOf = (status) => STATUS_RANK[status] ?? 0;

const isExpired = (order, now) =>
  Boolean(order.expiresAt && new Date(order.expiresAt) <= now);

/** Can the buyer still start a Chapa payment for this order? */
export const isOrderPayable = (order, now = new Date()) =>
  order.paymentMethod === "chapa" &&
  order.paymentStatus === "pending" &&
  order.orderStatus === "pending" &&
  !order.stockReleased &&
  !isExpired(order, now);

/**
 * Chapa confirmed the money. `before` is the order exactly as it was at the
 * moment the payment was recorded. Returns what to do with the order:
 *  - confirm:            stock is still held, just confirm the order
 *  - reserve_and_confirm: stock was given back, try to take it again
 *  - refund:             a person cancelled it, the money must be returned
 *  - keep:               the order already moved on, only record the payment
 */
export const planPaidOrder = (before) => {
  const { orderStatus, stockReleased, cancelReason } = before;

  if (orderStatus === "pending") {
    return { action: stockReleased ? "reserve_and_confirm" : "confirm" };
  }

  if (orderStatus === "cancelled" && AUTO_RECOVERABLE_CANCEL_REASONS.includes(cancelReason)) {
    return { action: stockReleased ? "reserve_and_confirm" : "confirm" };
  }

  if (CLOSING_STATUSES.includes(orderStatus)) {
    return { action: "refund" };
  }

  return { action: "keep" };
};

/**
 * May this order move to `next`? Used by seller, admin and factory manager
 * status updates so they all follow the same rules.
 */
export const checkStatusChange = (order, next) => {
  const current = order.orderStatus;
  if (current === next) return { ok: true, noop: true };

  if (TERMINAL_STATUSES.includes(current)) {
    return {
      ok: false,
      status: 409,
      message: `This order is already ${current} and can no longer be changed.`,
    };
  }

  const closing = CLOSING_STATUSES.includes(next);

  if (!closing && order.paymentMethod === "chapa" && order.paymentStatus !== "paid") {
    return {
      ok: false,
      status: 409,
      message: "This order has not been paid yet. It can only be cancelled or rejected.",
    };
  }

  if (!closing && rankOf(next) < rankOf(current)) {
    return {
      ok: false,
      status: 409,
      message: `An order cannot move back from ${current} to ${next}.`,
    };
  }

  return { ok: true };
};

/** Money maths in cents so 0.1 + 0.2 never produces 0.30000000000000004. */
export const toCents = (value) => Math.round(Number(value) * 100);

export const sumToCents = (values) =>
  values.reduce((sum, value) => sum + toCents(value), 0);

export const fromCents = (cents) => Number((cents / 100).toFixed(2));

/** Paid amount must cover the total (one cent of tolerance). */
export const isAmountSufficient = (paidAmount, totalCents) => {
  const paidCents = toCents(paidAmount);
  return Number.isFinite(paidCents) && Number.isFinite(totalCents) && paidCents >= totalCents - 1;
};

/** Chapa answered with an error: should the webhook be retried? */
export const isTransientError = (error) => {
  const status = error?.response?.status;
  if (!error?.response) return true; // network, timeout, database
  return status >= 500 || status === 429;
};
