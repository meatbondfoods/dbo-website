import { createClient } from "@supabase/supabase-js";
import { verifyHmacSignature } from "@/lib/server-hmac";
import { loadSigningKeys, SyncConfigError } from "@/lib/sync-config";
import {
  persistOrderStatusWithFallback,
  selectExistingOrder,
  statusPayloadSchema,
} from "@/lib/orderStatusSync";
import { dispatchCustomerOrderNotification } from "@/lib/customer-notifications";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let keys;
  try {
    keys = loadSigningKeys();
  } catch (err) {
    console.error("[order-status] secret misconfigured:", err instanceof SyncConfigError ? err.message : err);
    return Response.json({ error: "Integration is not configured" }, { status: 503 });
  }

  const signature = req.headers.get("x-meatbond-signature");
  const timestamp = req.headers.get("x-meatbond-timestamp");
  const keyId = req.headers.get("x-meatbond-key-id");

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return Response.json({ error: "Failed to read request body" }, { status: 400 });
  }

  const candidates = keyId ? keys.filter((k) => k.keyId === keyId) : keys;
  let verified = false;
  let authReason: string | undefined;

  for (const k of candidates) {
    const res = verifyHmacSignature(rawBody, k.secret, timestamp, signature);
    if (res.valid) {
      verified = true;
      break;
    }
    authReason = res.reason;
  }

  if (!verified) {
    return Response.json(
      { error: `Unauthorized webhook: ${authReason || "Invalid signature"}` },
      { status: 401 },
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Malformed JSON" }, { status: 400 });
  }

  const candidatePayload =
    json && typeof json === "object" && "payload" in json
      ? (json as Record<string, unknown>).payload
      : json;

  const parsed = statusPayloadSchema.safeParse(candidatePayload);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid order status payload", details: parsed.error.flatten() },
      { status: 422 },
    );
  }

  const payload = parsed.data;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("[order-status] database is not configured");
    return Response.json({ error: "Order store is not configured" }, { status: 503 });
  }

  try {
    const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { row: existingRow, error: selectErr } = await selectExistingOrder(db as any, payload.orderRef);
    if (selectErr) {
      console.warn("[order-status] pre-update lookup warning:", selectErr.message);
    }

    const existingSteps =
      existingRow && typeof existingRow.step_timestamps === "object" && existingRow.step_timestamps !== null
        ? (existingRow.step_timestamps as Record<string, string>)
        : null;

    const { data, error, droppedColumns } = await persistOrderStatusWithFallback({
      db: db as any,
      payload,
      now: new Date(),
      existingStepTimestamps: existingSteps,
    });

    if (droppedColumns.length > 0) {
      console.warn(
        `[order-status] stored ${payload.orderRef} (${payload.status}) without missing column(s): ${droppedColumns.join(", ")}`,
      );
    }

    if (error) {
      console.error("[order-status] web_orders update failed:", {
        orderRef: payload.orderRef,
        status: payload.status,
        code: error.code ?? null,
        message: error.message ?? null,
        details: error.details ?? null,
        hint: error.hint ?? null,
      });
      return Response.json({ error: "Could not store the order status" }, { status: 503 });
    }
    if (!data || data.length === 0) {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }

    if (existingRow?.status !== payload.status) {
      try {
        await dispatchCustomerOrderNotification({
          db,
          orderRef: payload.orderRef,
          status: payload.status,
          customerEmail: existingRow?.customer_email ?? null,
          customerPhone: existingRow?.delivery_phone ?? null,
          riderName: payload.rider?.name ?? existingRow?.rider_name ?? null,
          riderPhone: payload.rider?.phone ?? existingRow?.rider_phone ?? null,
        });
      } catch (notifyErr) {
        console.error("[order-status] non-fatal notification dispatch error:", notifyErr);
      }
    }
  } catch (err) {
    console.error("[order-status] database update exception:", err);
    return Response.json({ error: "Could not store the order status" }, { status: 503 });
  }

  return Response.json({ ok: true, orderRef: payload.orderRef, status: payload.status, paymentStatus: payload.paymentStatus ?? null, updated: true });
}
