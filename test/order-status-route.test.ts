import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyWebsiteDb, mig, WEBSITE_CHAIN } from "./helpers/pg-fixture.ts";
import {
  extractMissingColumnName,
  isMissingColumnError,
  persistOrderStatusWithFallback,
  selectExistingOrder,
  statusPayloadSchema,
  type WebOrderDbClient,
} from "../src/lib/orderStatusSync.ts";
import { dispatchCustomerOrderNotification } from "../src/lib/customer-notifications.ts";

test("isMissingColumnError & extractMissingColumnName match PostgREST PGRST204 and Postgres 42703 messages", () => {
  const pgrst = {
    code: "PGRST204",
    message: "Could not find the 'step_timestamps' column of 'web_orders' in the schema cache",
  };
  assert.equal(isMissingColumnError(pgrst), true);
  assert.equal(extractMissingColumnName(pgrst), "step_timestamps");

  const pgRel = {
    code: "42703",
    message: 'column "rider_name" of relation "web_orders" does not exist',
  };
  assert.equal(isMissingColumnError(pgRel), true);
  assert.equal(extractMissingColumnName(pgRel), "rider_name");

  const pgPlain = {
    message: "column web_orders.delivery_date does not exist",
  };
  assert.equal(isMissingColumnError(pgPlain), true);
  assert.equal(extractMissingColumnName(pgPlain), "delivery_date");

  const checkViolation = {
    code: "23514",
    message: 'new row for relation "web_orders" violates check constraint "web_orders_status_check"',
  };
  assert.equal(isMissingColumnError(checkViolation), false);
  assert.equal(extractMissingColumnName(checkViolation), null);
});

test("selectExistingOrder & persistOrderStatusWithFallback degrade gracefully on PostgREST schema-cache missing columns", async () => {
  const allowedCols = new Set(["id", "order_ref", "status", "status_changed_at", "payment_status", "delivery_phone", "customer_email"]);
  const captured: { doc: Record<string, unknown> | null } = { doc: null };
  let updateCalls = 0;

  const mockDb: WebOrderDbClient = {
    from() {
      let selectCols = "";
      let updateDoc: Record<string, unknown> | null = null;
      const chain: any = {
        select(cols: string) {
          selectCols = cols;
          return chain;
        },
        update(doc: Record<string, unknown>) {
          updateDoc = doc;
          updateCalls += 1;
          return chain;
        },
        eq() {
          return chain;
        },
        async maybeSingle() {
          const requested = selectCols.split(",").map((s) => s.trim()).filter(Boolean);
          const missing = requested.find((c) => !allowedCols.has(c));
          if (missing) {
            return {
              data: null,
              error: {
                code: "PGRST204",
                message: `Could not find the '${missing}' column of 'web_orders' in the schema cache`,
              },
            };
          }
          return {
            data: { id: "ord-1", status: "accepted", delivery_phone: "01711111111", customer_email: "buyer@test.com" },
            error: null,
          };
        },
        then(resolve: any) {
          if (updateDoc) {
            const missing = Object.keys(updateDoc).find((c) => !allowedCols.has(c));
            if (missing) {
              return Promise.resolve({
                data: null,
                error: {
                  code: "PGRST204",
                  message: `Could not find the '${missing}' column of 'web_orders' in the schema cache`,
                },
              }).then(resolve);
            }
            captured.doc = updateDoc;
            return Promise.resolve({ data: [{ id: "ord-1" }], error: null }).then(resolve);
          }
          return Promise.resolve({ data: [], error: null }).then(resolve);
        },
      };
      return chain;
    },
  };

  const sel = await selectExistingOrder(mockDb, "MBM-ORD-2026-001010");
  assert.equal(sel.error, null);
  assert.equal(sel.row?.status, "accepted");
  assert.equal(sel.row?.customer_email, "buyer@test.com");

  const payload = statusPayloadSchema.parse({
    orderRef: "MBM-ORD-2026-001010",
    status: "dispatched",
    paymentStatus: "paid",
    stepTimestamps: { dispatched: "2026-12-07T03:00:00Z" },
    deliveryDate: "2026-12-07",
    rider: { id: "r1", name: "Kamal", phone: "01900000001", vehicleNumber: "Ctg-11", deliveryNumber: "DEL-1" },
  });

  const res = await persistOrderStatusWithFallback({ db: mockDb, payload });
  assert.equal(res.error, null);
  assert.deepEqual(res.data, [{ id: "ord-1" }]);
  assert.ok(updateCalls > 1);
  assert.deepEqual(Object.keys(captured.doc || {}).sort(), ["payment_status", "status", "status_changed_at"]);
  assert.equal(captured.doc?.status, "dispatched");
  assert.equal(captured.doc?.payment_status, "paid");
});

test("persistOrderStatusWithFallback stops immediately on CHECK constraint error 23514 without extra retries", async () => {
  let calls = 0;
  const mockDb: WebOrderDbClient = {
    from() {
      const chain: any = {
        update() {
          calls += 1;
          return chain;
        },
        eq() {
          return chain;
        },
        select() {
          return Promise.resolve({
            data: null,
            error: {
              code: "23514",
              message: 'new row for relation "web_orders" violates check constraint "web_orders_status_check"',
            },
          });
        },
      };
      return chain;
    },
  };

  const payload = statusPayloadSchema.parse({ orderRef: "MBM-ORD-2026-001010", status: "confirmed" });
  const res = await persistOrderStatusWithFallback({ db: mockDb, payload });
  assert.equal(calls, 1);
  assert.equal(res.error?.code, "23514");
});

test("real Postgres (PGlite): 108 without 110 stores full ERP status payload via fallback, and 108+110 stores all tracking fields", async () => {
  const db = await emptyWebsiteDb();
  for (const f of WEBSITE_CHAIN) await db.exec(mig(f));
  await db.exec(mig("107_order_inbox_columns.sql"));
  await db.exec(mig("108_order_tracking_statuses.sql"));

  await db.query(
    `insert into public.web_orders (order_ref, idempotency_key, request_hash, payment_method, delivery_name, delivery_phone,
       delivery_line1, delivery_area, subtotal, delivery_charge, total)
     values ('MBM-ORD-2026-770001', 'idem-770001-000000000000', 'h77', 'cod', 'Nadia', '01777777777', 'Road 1', 'Agrabad', 450, 0, 450)`,
  );

  // Thin Supabase-shaped adapter backed by PGlite
  const pgAdapter: WebOrderDbClient = {
    from(table: string) {
      let mode: "select" | "update" = "select";
      let cols = "*";
      let doc: Record<string, unknown> = {};
      let eqCol = "";
      let eqVal = "";
      const chain: any = {
        select(c: string) {
          cols = c;
          return chain;
        },
        update(d: Record<string, unknown>) {
          mode = "update";
          doc = d;
          return chain;
        },
        eq(c: string, v: string) {
          eqCol = c;
          eqVal = v;
          return chain;
        },
        async maybeSingle() {
          try {
            const r = await db.query<any>(`select ${cols} from public.${table} where ${eqCol} = $1 limit 1`, [eqVal]);
            return { data: r.rows[0] ?? null, error: null };
          } catch (e: any) {
            return { data: null, error: { code: e.code, message: e.message } };
          }
        },
        then(resolve: any) {
          if (mode === "update") {
            const keys = Object.keys(doc);
            const sql = `update public.${table} set ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")} where ${eqCol} = $1 returning ${cols}`;
            return db
              .query<any>(sql, [eqVal, ...keys.map((k) => doc[k])])
              .then((r) => ({ data: r.rows, error: null }))
              .catch((e: any) => ({ data: null, error: { code: e.code, message: e.message } }))
              .then(resolve);
          }
          return Promise.resolve({ data: [], error: null }).then(resolve);
        },
      };
      return chain;
    },
  };

  const payload = statusPayloadSchema.parse({
    orderRef: "MBM-ORD-2026-770001",
    status: "dispatched",
    paymentStatus: "paid",
    stepTimestamps: { dispatched: "2026-12-07T03:00:00Z" },
    deliveryDate: "2026-12-07",
    rider: { name: "Arif", phone: "01800000001", vehicleNumber: "Ctg-99", deliveryNumber: "DEL-99" },
  });

  // Pre-110 DB: falls back seamlessly
  const preSel = await selectExistingOrder(pgAdapter, "MBM-ORD-2026-770001");
  assert.equal(preSel.error, null);
  assert.equal(preSel.row?.status, "pending_confirmation");

  const preUpd = await persistOrderStatusWithFallback({ db: pgAdapter, payload });
  assert.equal(preUpd.error, null);
  assert.ok(preUpd.droppedColumns.length >= 1);
  const preRow = (await db.query<any>(`select status, payment_status from public.web_orders where order_ref = 'MBM-ORD-2026-770001'`)).rows[0];
  assert.equal(preRow.status, "dispatched");
  assert.equal(preRow.payment_status, "paid");

  // Apply 110 -> full columns save with zero dropped columns
  await db.exec(mig("110_live_tracking_and_notifications.sql"));
  const postPayload = statusPayloadSchema.parse({
    orderRef: "MBM-ORD-2026-770001",
    status: "delivered",
    paymentStatus: "paid",
    stepTimestamps: { dispatched: "2026-12-07T03:00:00Z", delivered: "2026-12-07T04:00:00Z" },
    deliveryDate: "2026-12-07",
    rider: { name: "Arif", phone: "01800000001", deliveryNumber: "DEL-99" },
  });
  const postUpd = await persistOrderStatusWithFallback({ db: pgAdapter, payload: postPayload });
  assert.equal(postUpd.error, null);
  assert.deepEqual(postUpd.droppedColumns, []);
  const postRow = (await db.query<any>(`select status, rider_name, delivery_number, step_timestamps from public.web_orders where order_ref = 'MBM-ORD-2026-770001'`)).rows[0];
  assert.equal(postRow.status, "delivered");
  assert.equal(postRow.rider_name, "Arif");
  assert.equal(postRow.delivery_number, "DEL-99");
  assert.equal(postRow.step_timestamps.delivered, "2026-12-07T04:00:00Z");
});

test("dispatchCustomerOrderNotification is strictly non-fatal even when fetch and DB logging fail", async () => {
  const brokenDb = {
    from() {
      throw new Error("schema cache missing web_order_notifications");
    },
  } as any;

  await assert.doesNotReject(() =>
    dispatchCustomerOrderNotification({
      db: brokenDb,
      orderRef: "MBM-ORD-2026-770001",
      status: "confirmed",
      customerEmail: "cust@test.com",
      customerPhone: "01711111111",
      env: {
        RESEND_API_KEY: "re_test_123",
        SMS_WEBHOOK_URL: "https://sms.invalid/hook",
        NEXT_PUBLIC_SITE_URL: "https://meatbond-foods-mart.vercel.app",
      },
      fetchImpl: (async () => {
        throw new Error("network down");
      }) as typeof fetch,
    }),
  );
});
