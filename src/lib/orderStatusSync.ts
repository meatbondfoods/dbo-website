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

export interface DbErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
}

const MISSING_COL_PGRST_RE = /Could not find the '([^']+)' column of '[^']+' in the schema cache/i;
const MISSING_COL_PG_RE = /column\s+["']?([a-zA-Z0-9_.]+)["']?(?:\s+of relation\s+["']?[^"']+["']?)?\s+does not exist/i;

export const MIGRATION_110_OPTIONAL_COLUMNS = [
  "step_timestamps",
  "delivery_date",
  "rider_id",
  "rider_name",
  "rider_phone",
  "vehicle_number",
  "delivery_number",
] as const;

export function extractMissingColumnName(err: DbErrorLike | null | undefined): string | null {
  const msg = err?.message || "";
  const pgrstMatch = msg.match(MISSING_COL_PGRST_RE);
  if (pgrstMatch?.[1]) return pgrstMatch[1].trim();
  const pgMatch = msg.match(MISSING_COL_PG_RE);
  if (pgMatch?.[1]) {
    const raw = pgMatch[1].trim();
    return raw.includes(".") ? raw.split(".").pop() || null : raw;
  }
  return null;
}

export function isMissingColumnError(err: DbErrorLike | null | undefined): boolean {
  if (!err) return false;
  if (err.code === "PGRST204" || err.code === "42703") return true;
  const msg = err.message || "";
  return MISSING_COL_PGRST_RE.test(msg) || MISSING_COL_PG_RE.test(msg);
}

export interface ExistingWebOrderRow {
  id: string;
  status: string;
  step_timestamps?: Record<string, string> | null;
  delivery_phone?: string | null;
  customer_email?: string | null;
  rider_name?: string | null;
  rider_phone?: string | null;
}

export interface WebOrderDbClient {
  from: (table: "web_orders") => any;
}

export async function selectExistingOrder(
  db: WebOrderDbClient,
  orderRef: string,
): Promise<{ row: ExistingWebOrderRow | null; error: DbErrorLike | null }> {
  const selectClauses = [
    "id, status, step_timestamps, delivery_phone, customer_email, rider_name, rider_phone",
    "id, status, delivery_phone, customer_email",
    "id, status",
  ];

  let lastError: DbErrorLike | null = null;
  for (const cols of selectClauses) {
    const { data, error } = await db
      .from("web_orders")
      .select(cols)
      .eq("order_ref", orderRef)
      .maybeSingle();
    if (!error) {
      return { row: (data as ExistingWebOrderRow | null) ?? null, error: null };
    }
    lastError = error;
    if (!isMissingColumnError(error)) {
      return { row: null, error };
    }
  }
  return { row: null, error: lastError };
}

export async function persistOrderStatusWithFallback(params: {
  db: WebOrderDbClient;
  payload: StatusPayload;
  now?: Date;
  existingStepTimestamps?: Record<string, string> | null;
}): Promise<{ data: Array<{ id: string }> | null; error: DbErrorLike | null; droppedColumns: string[] }> {
  const { db, payload, now = new Date(), existingStepTimestamps } = params;
  let candidateDoc: Record<string, unknown> = buildOrderUpdate(payload, now, existingStepTimestamps);
  const droppedColumns: string[] = [];
  let strippedM110Bundle = false;

  for (let attempt = 0; attempt < 14; attempt++) {
    const { data, error } = await db
      .from("web_orders")
      .update(candidateDoc)
      .eq("order_ref", payload.orderRef)
      .select("id");

    if (!error) {
      return { data: (data as Array<{ id: string }>) ?? [], error: null, droppedColumns };
    }

    if (!isMissingColumnError(error)) {
      return { data: (data as Array<{ id: string }>) ?? null, error, droppedColumns };
    }

    const missingCol = extractMissingColumnName(error);
    if (missingCol && missingCol !== "status" && missingCol in candidateDoc) {
      const rest = { ...candidateDoc };
      delete rest[missingCol];
      candidateDoc = rest;
      droppedColumns.push(missingCol);
      continue;
    }

    if (!strippedM110Bundle) {
      const m110Present = MIGRATION_110_OPTIONAL_COLUMNS.filter((c) => c in candidateDoc);
      if (m110Present.length > 0) {
        const rest = { ...candidateDoc };
        for (const col of m110Present) delete rest[col];
        candidateDoc = rest;
        droppedColumns.push(...m110Present);
        strippedM110Bundle = true;
        continue;
      }
    }

    if ("status_changed_at" in candidateDoc) {
      const rest = { ...candidateDoc };
      delete rest.status_changed_at;
      candidateDoc = rest;
      droppedColumns.push("status_changed_at");
      continue;
    }

    if ("payment_status" in candidateDoc) {
      const rest = { ...candidateDoc };
      delete rest.payment_status;
      candidateDoc = rest;
      droppedColumns.push("payment_status");
      continue;
    }

    return { data: null, error, droppedColumns };
  }

  return { data: null, error: { message: "Exceeded retry budget while stripping missing columns" }, droppedColumns };
}
