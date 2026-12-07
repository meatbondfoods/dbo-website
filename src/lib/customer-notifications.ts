import type { SupabaseClient } from "@supabase/supabase-js";

export type NotifiableStatus = "confirmed" | "dispatched" | "delivered";

export function isNotifiableStatus(status: string): status is NotifiableStatus {
  return status === "confirmed" || status === "dispatched" || status === "delivered";
}

export function buildCustomerTrackingUrl(orderRef: string, siteUrl?: string): string {
  const base = (siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "https://meatbond-foods-mart.vercel.app").replace(/\/+$/, "");
  return `${base}/order/${encodeURIComponent(orderRef)}`;
}

export function buildCustomerNotificationMessage(params: {
  orderRef: string;
  status: NotifiableStatus;
  trackingUrl: string;
  riderName?: string | null;
  riderPhone?: string | null;
}): { subject: string; text: string; smsText: string } {
  const { orderRef, status, trackingUrl, riderName, riderPhone } = params;
  if (status === "confirmed") {
    return {
      subject: `Order ${orderRef} Confirmed — MeatBond Foods`,
      text: `Your MeatBond Foods order ${orderRef} has been confirmed!\n\nTrack your order live: ${trackingUrl}`,
      smsText: `MeatBond Foods: আপনার order ${orderRef} confirm হয়েছে! Live status দেখুন: ${trackingUrl}`,
    };
  }
  if (status === "dispatched") {
    const riderPart = riderName
      ? ` Rider: ${riderName}${riderPhone ? ` (${riderPhone})` : ""}.`
      : "";
    return {
      subject: `Order ${orderRef} Out for Delivery — MeatBond Foods`,
      text: `Your MeatBond Foods order ${orderRef} is out for delivery!${riderPart}\n\nTrack live rider location & ETA: ${trackingUrl}`,
      smsText: `MeatBond Foods: আপনার order ${orderRef} delivery-র জন্য বের হয়েছে!${riderPart} Live map: ${trackingUrl}`,
    };
  }
  return {
    subject: `Order ${orderRef} Delivered — MeatBond Foods`,
    text: `Your MeatBond Foods order ${orderRef} has been delivered. Thank you for choosing MeatBond Foods!\n\nView order receipt: ${trackingUrl}`,
    smsText: `MeatBond Foods: আপনার order ${orderRef} সফলভাবে deliver হয়েছে! ধন্যবাদ। ${trackingUrl}`,
  };
}

async function recordNotificationLog(
  db: SupabaseClient,
  row: {
    order_ref: string;
    status: string;
    channel: "email" | "sms" | "push";
    recipient: string | null;
    message: string;
    delivery_state: "sent" | "skipped" | "failed";
    error_message?: string | null;
  },
) {
  try {
    await (db as any)
      .from("web_order_notifications")
      .upsert([row], { onConflict: "order_ref,status,channel", ignoreDuplicates: true });
  } catch {
    // Graceful no-op if migration 110 has not yet been applied
  }
}

function createTimeoutSignal(ms: number): AbortSignal | undefined {
  try {
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
      return AbortSignal.timeout(ms);
    }
  } catch {
    // Runtime without AbortSignal.timeout
  }
  return undefined;
}

export async function dispatchCustomerOrderNotification(params: {
  db: SupabaseClient;
  orderRef: string;
  status: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  riderName?: string | null;
  riderPhone?: string | null;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<void> {
  try {
    if (!isNotifiableStatus(params.status)) return;
    const env = params.env ?? process.env;
    const doFetch = params.fetchImpl ?? fetch;
    const trackingUrl = buildCustomerTrackingUrl(params.orderRef, env.NEXT_PUBLIC_SITE_URL);
    const copy = buildCustomerNotificationMessage({
      orderRef: params.orderRef,
      status: params.status,
      trackingUrl,
      riderName: params.riderName,
      riderPhone: params.riderPhone,
    });

    // 1. Email notification (Resend API when configured)
    const resendKey = env.RESEND_API_KEY?.trim();
    const emailFrom = env.EMAIL_FROM?.trim() || "MeatBond Foods <orders@meatbondfoods.com>";
    if (params.customerEmail) {
      if (resendKey) {
        try {
          const res = await doFetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: emailFrom,
              to: [params.customerEmail],
              subject: copy.subject,
              text: copy.text,
            }),
            signal: createTimeoutSignal(5000),
          });
          await recordNotificationLog(params.db, {
            order_ref: params.orderRef,
            status: params.status,
            channel: "email",
            recipient: params.customerEmail,
            message: copy.text,
            delivery_state: res.ok ? "sent" : "failed",
            error_message: res.ok ? null : `HTTP ${res.status}`,
          });
        } catch (err) {
          await recordNotificationLog(params.db, {
            order_ref: params.orderRef,
            status: params.status,
            channel: "email",
            recipient: params.customerEmail,
            message: copy.text,
            delivery_state: "failed",
            error_message: err instanceof Error ? err.message : String(err),
          });
        }
      } else {
        await recordNotificationLog(params.db, {
          order_ref: params.orderRef,
          status: params.status,
          channel: "email",
          recipient: params.customerEmail,
          message: copy.text,
          delivery_state: "skipped",
          error_message: "RESEND_API_KEY not configured",
        });
      }
    }

    // 2. SMS notification (webhook provider when configured)
    const smsWebhook = env.SMS_WEBHOOK_URL?.trim();
    if (params.customerPhone) {
      if (smsWebhook) {
        try {
          const res = await doFetch(smsWebhook, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(env.SMS_WEBHOOK_SECRET ? { Authorization: `Bearer ${env.SMS_WEBHOOK_SECRET}` } : {}),
            },
            body: JSON.stringify({
              to: params.customerPhone,
              message: copy.smsText,
              orderRef: params.orderRef,
              status: params.status,
            }),
            signal: createTimeoutSignal(5000),
          });
          await recordNotificationLog(params.db, {
            order_ref: params.orderRef,
            status: params.status,
            channel: "sms",
            recipient: params.customerPhone,
            message: copy.smsText,
            delivery_state: res.ok ? "sent" : "failed",
            error_message: res.ok ? null : `HTTP ${res.status}`,
          });
        } catch (err) {
          await recordNotificationLog(params.db, {
            order_ref: params.orderRef,
            status: params.status,
            channel: "sms",
            recipient: params.customerPhone,
            message: copy.smsText,
            delivery_state: "failed",
            error_message: err instanceof Error ? err.message : String(err),
          });
        }
      } else {
        await recordNotificationLog(params.db, {
          order_ref: params.orderRef,
          status: params.status,
          channel: "sms",
          recipient: params.customerPhone,
          message: copy.smsText,
          delivery_state: "skipped",
          error_message: "SMS_WEBHOOK_URL not configured",
        });
      }
    }
  } catch (err) {
    console.error("[customer-notifications] non-fatal dispatch failure:", err);
  }
}
