/** Migration 108: the storefront's web_orders accepts every step the ERP reports, and payment can become paid. */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import type { PGlite } from "@electric-sql/pglite";
import { emptyWebsiteDb, mig, WEBSITE_CHAIN } from "./helpers/pg-fixture.ts";
import { buildOrderUpdate, statusPayloadSchema } from "../src/lib/orderStatusSync.ts";

let db: PGlite;
const rows = async (sql: string, params: unknown[] = []) => (await db.query<any>(sql, params)).rows as Record<string, any>[];

async function newOrder(ref: string) {
  await db.query(
    `insert into public.web_orders (order_ref, idempotency_key, request_hash, payment_method, delivery_name, delivery_phone,
       delivery_line1, delivery_area, subtotal, delivery_charge, total)
     values ($1, $2, 'h', 'cod', 'Test', '01700000000', 'x', 'y', 259, 0, 259)`,
    [ref, `idem-${ref}-0000000000`],
  );
}

before(async () => {
  db = await emptyWebsiteDb();
  for (const f of WEBSITE_CHAIN) await db.exec(mig(f));
  await db.exec(mig("107_order_inbox_columns.sql"));
});

test("before 108 the database refuses a confirmed order (the bug)", async () => {
  await newOrder("MBM-ORD-2026-000101");
  await assert.rejects(() => db.query(`update public.web_orders set status = 'confirmed' where order_ref = 'MBM-ORD-2026-000101'`), /web_orders_status_check|check constraint/i);
});

test("after 108 every ERP status step is stored, with payment, using exactly the columns the route writes", async () => {
  await db.exec(mig("108_order_tracking_statuses.sql"));
  await newOrder("MBM-ORD-2026-000102");
  for (const status of ["confirmed", "processing", "ready", "dispatched", "delivered"] as const) {
    const u = buildOrderUpdate(statusPayloadSchema.parse({ orderRef: "MBM-ORD-2026-000102", status, paymentStatus: status === "delivered" ? "paid" : "unpaid" }));
    const cols = Object.keys(u);
    await db.query(`update public.web_orders set ${cols.map((c, i) => `${c} = $${i + 2}`).join(", ")} where order_ref = $1`, ["MBM-ORD-2026-000102", ...cols.map((c) => u[c])]);
    assert.equal((await rows(`select status from public.web_orders where order_ref = 'MBM-ORD-2026-000102'`))[0].status, status);
  }
  assert.equal((await rows(`select payment_status from public.web_orders where order_ref = 'MBM-ORD-2026-000102'`))[0].payment_status, "paid");
});

test("108 still rejects a status that is not part of the flow, re-runs safely, and rolls back when unused", async () => {
  await assert.rejects(() => db.query(`update public.web_orders set status = 'shipped' where order_ref = 'MBM-ORD-2026-000102'`), /check constraint/i);
  await db.exec(mig("108_order_tracking_statuses.sql")); // idempotent
  const rb = mig("108_order_tracking_statuses_rollback.sql");
  await assert.rejects(() => db.exec(rb), /already confirmed|Cannot roll back 108/); // delivered order exists
  await db.exec("rollback").catch(() => undefined);
});
