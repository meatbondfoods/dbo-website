import { z } from "zod";

export const ORDER_STATUSES = [
  "pending_confirmation", "accepted", "confirmed", "processing", "ready", "dispatched", "delivered",
  "on_hold", "rejected", "cancelled",
] as const;

/** Body of an ERP order.status.update event (raw or wrapped in an envelope). */
export const statusPayloadSchema = z.object({
  orderRef: z.string().min(1),
  status: z.enum(ORDER_STATUSES),
  /** unpaid | paid | failed | refunded. Set by the ERP once the invoice is paid; never by the website. */
  paymentStatus: z.enum(["unpaid", "paid", "failed", "refunded"]).optional(),
  salesOrderId: z.string().optional().nullable(),
  reason: z.string().optional().nullable(),
  timestamp: z.string().optional(),
});

export type StatusPayload = z.infer<typeof statusPayloadSchema>;

/**
 * The web_orders columns an ERP status event may change. Only columns that exist on the storefront's
 * web_orders table (status, status_changed_at, payment_status): writing any other column makes the
 * whole update fail.
 */
export function buildOrderUpdate(p: StatusPayload, now: Date = new Date()): Record<string, unknown> {
  const update: Record<string, unknown> = { status: p.status, status_changed_at: now.toISOString() };
  if (p.paymentStatus) update.payment_status = p.paymentStatus;
  return update;
}
