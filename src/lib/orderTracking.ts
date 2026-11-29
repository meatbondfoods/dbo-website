/**
 * Customer-facing order tracking. The storefront status mirrors the ERP:
 *   Pending review -> Order received, Confirmed -> Confirmed, Processing -> Preparing,
 *   Ready for dispatch -> Ready, Dispatched -> Out for delivery, Delivered -> Delivered.
 */
export interface TrackingStep { key: string; label: string }

export const TRACKING_STEPS: TrackingStep[] = [
  { key: "pending_confirmation", label: "Order received" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "dispatched", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];

/** "accepted" is the ERP having taken the order into its inbox: still the first step for the customer. */
const ALIAS: Record<string, string> = { accepted: "pending_confirmation" };

/** Index of the current step (0-based). Unknown statuses fall back to the first step. */
export function trackingIndex(status: string): number {
  const key = ALIAS[status] ?? status;
  return Math.max(0, TRACKING_STEPS.findIndex((s) => s.key === key));
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = { cod: "Cash on delivery", bkash: "bKash", nagad: "Nagad", card: "Card" };
export const PAYMENT_STATUS_LABEL: Record<string, string> = { unpaid: "Unpaid", paid: "Paid", failed: "Payment failed", refunded: "Refunded" };

/** Payment text for the customer: Paid once the ERP invoice is paid; COD unpaid reads "Pay upon delivery". */
export function paymentText(method: string, status?: string | null): string {
  if (status === "paid") return "Paid";
  if (method === "cod" && (!status || status === "unpaid")) return "Pay upon delivery";
  return PAYMENT_STATUS_LABEL[status ?? "unpaid"] ?? String(status);
}
