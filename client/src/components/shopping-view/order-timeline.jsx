import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

// Customer-facing journey. Several backend statuses map onto one step.
export const ORDER_STEPS = [
  { id: "placed", label: "Order placed", statuses: ["pending"] },
  { id: "confirmed", label: "Confirmed", statuses: ["confirmed", "approved"] },
  { id: "preparing", label: "Being prepared", statuses: ["inProcess"] },
  { id: "shipping", label: "On the way", statuses: ["inShipping", "shipped"] },
  { id: "delivered", label: "Delivered", statuses: ["delivered", "completed"] },
];

const CLOSED = {
  rejected: "Order rejected",
  cancelled: "Order cancelled",
};

// Index of the step an order is on, or -1 for rejected/cancelled/unknown.
export function getStepIndex(status) {
  return ORDER_STEPS.findIndex((step) => step.statuses.includes(status));
}

// Short customer-facing label and a colour tone for a backend status.
export function describeStatus(status) {
  if (CLOSED[status]) {
    return { label: status === "rejected" ? "Rejected" : "Cancelled", tone: "closed" };
  }
  const index = getStepIndex(status);
  if (index === -1) return { label: status || "Unknown", tone: "neutral" };
  const done = index === ORDER_STEPS.length - 1;
  return { label: ORDER_STEPS[index].label, tone: done ? "done" : "active" };
}

export const STATUS_TONE_CLASS = {
  done: "bg-highland/10 text-highland",
  active: "bg-nile/10 text-nile",
  closed: "bg-clay/10 text-clay",
  neutral: "bg-muted text-muted-foreground",
};

function formatWhen(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// Only some steps have a recorded time; the rest show nothing rather than guess.
function stepTime(step, order, isCurrent) {
  if (step.id === "placed") return formatWhen(order?.createdAt || order?.orderDate);
  if (step.id === "confirmed") return formatWhen(order?.approvedAt);
  if (step.id === "delivered") return formatWhen(order?.deliveredAt);
  if (isCurrent) return formatWhen(order?.orderUpdateDate || order?.updatedAt);
  return "";
}

function Node({ state }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 bg-background",
        state === "done" && "border-primary bg-primary text-primary-foreground",
        state === "current" && "border-gold ring-4 ring-gold/25",
        state === "upcoming" && "border-border"
      )}
    >
      {state === "done" && <Check className="h-4 w-4" />}
      {state === "current" && <span className="h-2.5 w-2.5 rounded-full bg-gold" />}
    </span>
  );
}

function OrderTimeline({ order, className }) {
  const status = order?.orderStatus;

  if (CLOSED[status]) {
    return (
      <div
        role="status"
        className={cn(
          "flex items-start gap-3 rounded-md border border-clay/30 bg-clay/5 p-4",
          className
        )}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-clay text-white">
          <X className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="text-sm">
          <p className="font-medium text-foreground">{CLOSED[status]}</p>
          <p className="mt-0.5 text-muted-foreground">
            {order?.needsRefund
              ? "Your refund is being processed by the shop."
              : order?.paymentStatus === "refunded"
              ? "Your payment has been refunded."
              : "This order will not be delivered."}
          </p>
          {formatWhen(order?.orderUpdateDate || order?.updatedAt) && (
            <p className="mt-1 text-xs text-muted-foreground">
              {formatWhen(order?.orderUpdateDate || order?.updatedAt)}
            </p>
          )}
        </div>
      </div>
    );
  }

  const current = getStepIndex(status);
  if (current === -1) return null;
  const stateOf = (i) =>
    i < current || (i === current && i === ORDER_STEPS.length - 1)
      ? "done"
      : i === current
      ? "current"
      : "upcoming";

  return (
    <div className={className}>
      {/* Small screens: vertical */}
      <ol className="md:hidden" aria-label="Order progress">
        {ORDER_STEPS.map((step, i) => {
          const state = stateOf(i);
          const when = stepTime(step, order, state === "current");
          return (
            <li
              key={step.id}
              aria-current={state === "current" ? "step" : undefined}
              className="flex gap-3"
            >
              <div className="flex flex-col items-center">
                <Node state={state} />
                {i < ORDER_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "my-1 w-0.5 flex-1 min-h-[1.25rem]",
                      i < current ? "bg-primary" : "bg-border"
                    )}
                  />
                )}
              </div>
              <div className="pb-4 pt-0.5">
                <p
                  className={cn(
                    "text-sm",
                    state === "upcoming"
                      ? "text-muted-foreground"
                      : "font-medium text-foreground"
                  )}
                >
                  {step.label}
                </p>
                {when && <p className="text-xs text-muted-foreground">{when}</p>}
              </div>
            </li>
          );
        })}
      </ol>

      {/* md and up: horizontal */}
      <ol className="hidden md:flex" aria-label="Order progress">
        {ORDER_STEPS.map((step, i) => {
          const state = stateOf(i);
          const when = stepTime(step, order, state === "current");
          const last = i === ORDER_STEPS.length - 1;
          return (
            <li
              key={step.id}
              aria-current={state === "current" ? "step" : undefined}
              className="flex flex-1 flex-col items-center text-center"
            >
              <div className="flex w-full items-center">
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-0.5 flex-1",
                    i === 0 ? "bg-transparent" : i <= current ? "bg-primary" : "bg-border"
                  )}
                />
                <Node state={state} />
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-0.5 flex-1",
                    last ? "bg-transparent" : i < current ? "bg-primary" : "bg-border"
                  )}
                />
              </div>
              <p
                className={cn(
                  "mt-2 px-1 text-sm",
                  state === "upcoming"
                    ? "text-muted-foreground"
                    : "font-medium text-foreground"
                )}
              >
                {step.label}
              </p>
              {when && <p className="px-1 text-xs text-muted-foreground">{when}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default OrderTimeline;
