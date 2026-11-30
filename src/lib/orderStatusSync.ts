import { z } from "zod";

export const ORDER_STATUSES = [
  "pending_confirmation", "accepted", "confirmed", "processing", "ready", "dispatched", "delivered",
  "on_hold", "rejected", "cancelled",
] as const;

export const riderPayloadSchema = z.object({
  id: z.string().optional().nullable(),
  name: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  vehicleNumber: z.string().optional().nullable(),
  deliveryNumber: z.string().optional().nullable(),
});

/** Body of an ERP order.status.update event (raw or wrapped in an envelope). */
export const statusPayloadSchema = z.object({
  orderRef: z.string().min(1),
  status: z.enum(ORDER_STATUSES),
  /** unpaid | paid | failed | refunded. Set by the ERP once the invoice is paid; never by the website. */
  paymentStatus: z.enum(["unpaid", "paid", "failed", "refunded"]).optional(),
  salesOrderId: z.string().optional().nullable(),
  reason: z.string().optional().nullable(),
  stepTimestamps: z.record(z.string()).optional(),
  deliveryDate: z.string().optional().nullable(),
  rider: riderPayloadSchema.optional().nullable(),
  timestamp: z.string().optional(),
});

export type StatusPayload = z.infer<typeof statusPayloadSchema>;

/**
 * The web_orders columns an ERP status event may change.
 * Always includes status and status_changed_at (and payment_status if present),
 * plus optional step_timestamps / delivery_date / rider columns when provided.
 */
export function buildOrderUpdate(
  p: StatusPayload,
  now: Date = new Date(),
  existingStepTimestamps?: Record<string, string> | null,
): Record<string, unknown> {
  const update: Record<string, unknown> = { status: p.status, status_changed_at: now.toISOString() };
  if (p.paymentStatus) update.payment_status = p.paymentStatus;
  if (p.stepTimestamps) {
    update.step_timestamps = { ...(existingStepTimestamps ?? {}), ...p.stepTimestamps };
  }
  if (p.deliveryDate) {
    update.delivery_date = p.deliveryDate;
  }
  if (p.rider) {
    if (p.rider.id !== undefined) update.rider_id = p.rider.id || null;
    if (p.rider.name !== undefined) update.rider_name = p.rider.name || null;
    if (p.rider.phone !== undefined) update.rider_phone = p.rider.phone || null;
    if (p.rider.vehicleNumber !== undefined) update.vehicle_number = p.rider.vehicleNumber || null;
    if (p.rider.deliveryNumber !== undefined) update.delivery_number = p.rider.deliveryNumber || null;
  }
  return update;
}
