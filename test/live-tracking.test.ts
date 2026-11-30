import { test, before } from "node:test";
import assert from "node:assert/strict";
import type { PGlite } from "@electric-sql/pglite";
import { emptyWebsiteDb, mig, WEBSITE_CHAIN } from "./helpers/pg-fixture.ts";
import { buildOrderUpdate, statusPayloadSchema } from "../src/lib/orderStatusSync.ts";
import { computeLiveDeliveryMetrics, FACILITY_COORDS, resolveAreaCoordinates } from "../src/lib/area-coordinates.ts";
import { buildCustomerNotificationMessage, buildCustomerTrackingUrl } from "../src/lib/customer-notifications.ts";
import { resolveErpTrackingUrl } from "../src/lib/erp-live-tracking.ts";
import { DEFAULTS } from "../src/lib/content/defaults.ts";

let db: PGlite;
const rows = async (sql: string, params: unknown[] = []) => (await db.query<any>(sql, params)).rows as Record<string, any>[];

before(async () => {
  db = await emptyWebsiteDb();
  for (const f of WEBSITE_CHAIN) await db.exec(mig(f));
  await db.exec(mig("107_order_inbox_columns.sql"));
  await db.exec(mig("108_order_tracking_statuses.sql"));
  await db.exec(mig("110_live_tracking_and_notifications.sql"));
});

test("110: web_orders stores step_timestamps and rider fields, and web_order_notifications blocks anon", async () => {
  await db.query(
    `insert into public.web_orders (order_ref, idempotency_key, request_hash, payment_method, delivery_name, delivery_phone,
       delivery_line1, delivery_area, subtotal, delivery_charge, total)
     values ('MBM-ORD-2026-550001', 'idem-550001-000000000000', 'h55', 'cod', 'Track User', '01755555555', 'Road 5', 'Nasirabad', 580, 0, 580)`,
  );

  const p1 = statusPayloadSchema.parse({
    orderRef: "MBM-ORD-2026-550001",
    status: "confirmed",
    stepTimestamps: { pending_confirmation: "2026-12-01T01:00:00Z", confirmed: "2026-12-01T01:05:00Z" },
  });
  const u1 = buildOrderUpdate(p1);
  await db.query(
    `update public.web_orders set status = $2, status_changed_at = $3, step_timestamps = $4::jsonb where order_ref = $1`,
    ["MBM-ORD-2026-550001", u1.status, u1.status_changed_at, JSON.stringify(u1.step_timestamps)],
  );

  const p2 = statusPayloadSchema.parse({
    orderRef: "MBM-ORD-2026-550001",
    status: "dispatched",
    rider: { name: "Karim Rider", phone: "01900000001", vehicleNumber: "Ctg-Ha-1122", deliveryNumber: "DEL-2026-0001" },
    stepTimestamps: { dispatched: "2026-12-01T01:20:00Z" },
  });
  const existing = (await rows(`select step_timestamps from public.web_orders where order_ref = 'MBM-ORD-2026-550001'`))[0].step_timestamps;
  const u2 = buildOrderUpdate(p2, new Date(), existing);
  assert.equal((u2.step_timestamps as Record<string, string>).confirmed, "2026-12-01T01:05:00Z");
  assert.equal((u2.step_timestamps as Record<string, string>).dispatched, "2026-12-01T01:20:00Z");
  assert.equal(u2.rider_name, "Karim Rider");
  assert.equal(u2.rider_phone, "01900000001");

  await db.exec("set role anon");
  try {
    await assert.rejects(() => db.query(`select * from public.web_order_notifications`), /permission denied/);
  } finally {
    await db.exec("reset role");
  }

  // Rollback and re-apply 110 cleanly
  await db.exec(mig("110_live_tracking_and_notifications_rollback.sql"));
  await db.exec(mig("110_live_tracking_and_notifications.sql"));
});

test("computeLiveDeliveryMetrics calculates realistic Chattogram distance and ETA", () => {
  const dest = resolveAreaCoordinates("Nasirabad");
  assert.ok(dest.lat > 22 && dest.lng > 91);

  const metrics = computeLiveDeliveryMetrics({
    area: "Nasirabad",
    riderLat: FACILITY_COORDS.lat,
    riderLng: FACILITY_COORDS.lng,
    speedKmh: 24,
  });
  assert.ok(metrics.distanceRemainingKm != null && metrics.distanceRemainingKm > 1);
  assert.ok(metrics.etaMinutes != null && metrics.etaMinutes >= 3);

  const withoutRider = computeLiveDeliveryMetrics({ area: "Nasirabad", riderLat: null, riderLng: null });
  assert.equal(withoutRider.distanceRemainingKm, null);
  assert.equal(withoutRider.etaMinutes, null);
});

test("customer notification messages include tracking link and rider details on dispatch", () => {
  const trackingUrl = buildCustomerTrackingUrl("MBM-ORD-2026-550001", "https://meatbond-foods-mart.vercel.app");
  assert.equal(trackingUrl, "https://meatbond-foods-mart.vercel.app/order/MBM-ORD-2026-550001");

  const conf = buildCustomerNotificationMessage({
    orderRef: "MBM-ORD-2026-550001",
    status: "confirmed",
    trackingUrl,
  });
  assert.ok(conf.text.includes(trackingUrl));
  assert.ok(conf.smsText.includes("MBM-ORD-2026-550001"));

  const disp = buildCustomerNotificationMessage({
    orderRef: "MBM-ORD-2026-550001",
    status: "dispatched",
    trackingUrl,
    riderName: "Karim Rider",
    riderPhone: "01900000001",
  });
  assert.ok(disp.text.includes("Karim Rider"));
  assert.ok(disp.text.includes("01900000001"));
  assert.ok(disp.smsText.includes(trackingUrl));
});

test("resolveErpTrackingUrl derives /api/integrations/order-tracking and defaults include businessHours", () => {
  assert.equal(
    resolveErpTrackingUrl("MBM-ORD-2026-550001", {
      NODE_ENV: "production",
      ERP_INTEGRATION_URL: "https://erp.example.com/api/integrations/web-orders",
    }),
    "https://erp.example.com/api/integrations/order-tracking?orderRef=MBM-ORD-2026-550001",
  );
  assert.match(DEFAULTS.site.businessHours, /10:00.*20:00/);
});
