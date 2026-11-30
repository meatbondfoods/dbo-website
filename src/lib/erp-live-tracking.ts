import { computeHmacSignature } from "./server-hmac.ts";
import { loadSigningKeys } from "./sync-config.ts";
import type { RiderInfo } from "./domain/types.ts";

export interface ErpLiveTrackingResponse {
  orderRef: string;
  status: string;
  paymentStatus?: string;
  deliveryArea?: string;
  deliveryCity?: string;
  deliveryDate?: string | null;
  stepTimestamps?: Record<string, string>;
  rider?: RiderInfo | null;
  gpsStatus: "live" | "updating" | "unavailable";
  lat: number | null;
  lng: number | null;
  speedKmh: number | null;
  heading: number | null;
  lastPingAt: string | null;
  pingAgeSeconds: number | null;
}

export function resolveErpTrackingUrl(orderRef: string, env: Record<string, string | undefined> = process.env): string | null {
  const raw = env.ERP_INTEGRATION_URL?.trim();
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    if (u.protocol !== "https:" && !(local && env.NODE_ENV !== "production")) return null;
    u.pathname = u.pathname.replace(/\/web-orders\/?$/, "/order-tracking");
    u.search = `?orderRef=${encodeURIComponent(orderRef)}`;
    return u.toString();
  } catch {
    return null;
  }
}

export async function fetchErpLiveTracking(
  orderRef: string,
  opts: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch } = {},
): Promise<ErpLiveTrackingResponse | null> {
  const env = opts.env ?? process.env;
  const url = resolveErpTrackingUrl(orderRef, env);
  if (!url) return null;

  let key;
  try {
    key = loadSigningKeys(env)[0];
  } catch {
    return null;
  }

  const ts = Date.now();
  const signature = computeHmacSignature(orderRef, key.secret, ts);
  const doFetch = opts.fetchImpl ?? fetch;

  try {
    const res = await doFetch(url, {
      method: "GET",
      headers: {
        "x-meatbond-signature": signature,
        "x-meatbond-timestamp": String(ts),
        "x-meatbond-key-id": key.keyId,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as ErpLiveTrackingResponse;
  } catch {
    return null;
  }
}
