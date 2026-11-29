import { test } from "node:test";
import assert from "node:assert/strict";
import { TRACKING_STEPS, trackingIndex, paymentText } from "../src/lib/orderTracking.ts";
import { buildOrderUpdate, statusPayloadSchema } from "../src/lib/orderStatusSync.ts";

test("ERP statuses map to the customer's steps: received, confirmed, preparing, ready, out for delivery, delivered", () => {
  assert.deepEqual(TRACKING_STEPS.map((s) => s.label), ["Order received", "Confirmed", "Preparing", "Ready", "Out for delivery", "Delivered"]);
  const expected: Record<string, number> = { pending_confirmation: 0, accepted: 0, confirmed: 1, processing: 2, ready: 3, dispatched: 4, delivered: 5 };
  for (const [status, idx] of Object.entries(expected)) assert.equal(trackingIndex(status), idx, status);
  assert.equal(trackingIndex("something-new"), 0);
});

test("payment text: Paid once paid, COD unpaid says Pay upon delivery", () => {
  assert.equal(paymentText("cod", "unpaid"), "Pay upon delivery");
  assert.equal(paymentText("cod", undefined), "Pay upon delivery");
  assert.equal(paymentText("cod", "paid"), "Paid");
  assert.equal(paymentText("bkash", "paid"), "Paid");
  assert.equal(paymentText("bkash", "unpaid"), "Unpaid");
  assert.equal(paymentText("card", "refunded"), "Refunded");
});

test("an ERP status event writes only columns the storefront web_orders table has", () => {
  const p = statusPayloadSchema.parse({ orderRef: "MBM-ORD-2026-001006", status: "delivered", paymentStatus: "paid", salesOrderId: "abc", reason: "x" });
  const u = buildOrderUpdate(p, new Date("2026-11-30T10:00:00Z"));
  assert.deepEqual(Object.keys(u).sort(), ["payment_status", "status", "status_changed_at"]);
  assert.equal(u.status, "delivered");
  assert.equal(u.payment_status, "paid");
  const noPay = buildOrderUpdate(statusPayloadSchema.parse({ orderRef: "MBM-ORD-2026-001006", status: "confirmed" }));
  assert.equal("payment_status" in noPay, false);
});

test("the payload accepts every ERP order status and rejects unknown ones", () => {
  for (const status of ["pending_confirmation", "accepted", "confirmed", "processing", "ready", "dispatched", "delivered", "on_hold", "rejected", "cancelled"]) {
    assert.equal(statusPayloadSchema.safeParse({ orderRef: "MBM-ORD-2026-000001", status }).success, true, status);
  }
  assert.equal(statusPayloadSchema.safeParse({ orderRef: "MBM-ORD-2026-000001", status: "shipped" }).success, false);
  assert.equal(statusPayloadSchema.safeParse({ orderRef: "MBM-ORD-2026-000001", status: "confirmed", paymentStatus: "maybe" }).success, false);
});
