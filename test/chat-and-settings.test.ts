import { test, before } from "node:test";
import assert from "node:assert/strict";
import type { PGlite } from "@electric-sql/pglite";
import { websiteDb, mig } from "./helpers/pg-fixture.ts";
import { DEFAULTS } from "../src/lib/content/defaults.ts";
import { computeHmacSignature } from "../src/lib/server-hmac.ts";
import {
  answerCustomerQuestion,
  buildFacebookPageUrl,
  buildMessengerUrl,
  buildWhatsAppUrl,
  HUMAN_HANDOFF_MESSAGE,
} from "../src/lib/chat-assistant.ts";
import { processSiteSettingsSyncEvent, type SiteSettingsApplier } from "../src/lib/site-settings-sync.ts";
import type { Product } from "../src/lib/domain/types.ts";

const TEST_SECRET = "a_very_long_test_signing_secret_at_least_32_chars";
const KEYS = [{ keyId: "k1", secret: TEST_SECRET }];

function sign(body: string, ts = Date.now()) {
  const sig = computeHmacSignature(body, TEST_SECRET, ts);
  return { signature: sig, timestamp: String(ts), keyId: "k1" };
}

const sampleProducts: Product[] = [
  {
    id: "p-1",
    slug: "sonali-chicken",
    name: "Sonali Chicken Dressed",
    categoryId: "cat-1",
    description: "Fresh chilled sonali chicken",
    images: [],
    availability: "in_stock",
    tags: ["chicken", "halal"],
    rating: 0,
    reviewCount: 0,
    isPublished: true,
    options: [
      { id: "v-1", label: "1 kg", grams: 1000, price: 320, compareAtPrice: 350, isAvailable: true },
    ],
  },
];

test("Messenger and WhatsApp URL helpers normalize MeatBond defaults safely", () => {
  assert.equal(buildMessengerUrl("https://www.facebook.com/meatbondfoods"), "https://m.me/meatbondfoods");
  assert.equal(buildMessengerUrl("meatbondfoods"), "https://m.me/meatbondfoods");
  assert.equal(buildMessengerUrl("10987654321"), "https://m.me/10987654321");
  assert.equal(buildMessengerUrl("javascript:alert(1)"), "https://m.me/meatbondfoods");

  assert.equal(buildFacebookPageUrl("https://www.facebook.com/meatbondfoods"), "https://www.facebook.com/meatbondfoods");
  assert.equal(buildWhatsAppUrl("01585448992"), "https://wa.me/8801585448992");
  assert.equal(buildWhatsAppUrl("+880 1585-448992"), "https://wa.me/8801585448992");
  assert.equal(buildWhatsAppUrl(""), null);
});

test("defaults include MeatBond email, phone/WhatsApp, Facebook Page and enabled chat button", () => {
  assert.equal(DEFAULTS.site.email, "meatbondfoods@gmail.com");
  assert.equal(DEFAULTS.site.phone, "01585448992");
  assert.equal(DEFAULTS.site.whatsapp, "01585448992");
  assert.equal(DEFAULTS.site.facebook, "https://www.facebook.com/meatbondfoods");
  assert.equal(DEFAULTS.site.messengerPage, "https://www.facebook.com/meatbondfoods");
  assert.equal(DEFAULTS.site.showChatButton, true);
});

test("FAQ assistant answers greeting, published offer price, order steps, delivery info, and human handoff", () => {
  const ctx = { products: sampleProducts, commerce: DEFAULTS.commerce, site: DEFAULTS.site };

  const greet = answerCustomerQuestion("Assalamu Alaikum", ctx);
  assert.equal(greet.intent, "greeting");
  assert.equal(greet.handoff, false);

  const price = answerCustomerQuestion("দাম কত?", ctx);
  assert.equal(price.intent, "price_list");
  assert.match(price.text, /Sonali Chicken Dressed/);
  assert.match(price.text, /৳320/);
  assert.match(price.text, /regular ৳350/);

  const noProducts = answerCustomerQuestion("দাম কত?", { ...ctx, products: [] });
  assert.equal(noProducts.intent, "price_list");
  assert.doesNotMatch(noProducts.text, /৳/);

  const order = answerCustomerQuestion("কীভাবে order করবো?", ctx);
  assert.equal(order.intent, "how_to_order");
  assert.match(order.text, /\/checkout/);

  const delivery = answerCustomerQuestion("ডেলিভারি চার্জ কত?", ctx);
  assert.equal(delivery.intent, "delivery");
  assert.match(delivery.text, /7 km/);

  const deliveryInactive = answerCustomerQuestion("delivery info", {
    ...ctx,
    commerce: { ...DEFAULTS.commerce, active: false },
  });
  assert.equal(deliveryInactive.intent, "delivery");
  assert.match(deliveryInactive.text, /have not been announced yet/i);

  const unrelated = answerCustomerQuestion("আজকের আবহাওয়া কেমন?", ctx);
  assert.equal(unrelated.intent, "handoff");
  assert.equal(unrelated.handoff, true);
  assert.ok(unrelated.text.includes(HUMAN_HANDOFF_MESSAGE));
});

let db: PGlite;
before(async () => {
  db = await websiteDb();
});

function makeSettingsApplier(pglite: PGlite): SiteSettingsApplier {
  return {
    async rpc(fn, args) {
      await pglite.exec("set role service_role");
      try {
        const res = await pglite.query(`select public.${fn}($1::jsonb) as res`, [JSON.stringify(args.p_payload)]);
        return { data: (res.rows[0] as any)?.res, error: null };
      } catch (e) {
        return { data: null, error: { message: (e as Error).message } };
      } finally {
        await pglite.exec("reset role");
      }
    },
  };
}

test("site-settings receiver verifies HMAC, updates web_site_settings, and enforces RLS", async () => {
  const payload = {
    eventId: "22222222-2222-2222-2222-222222222222",
    schemaVersion: 1,
    eventType: "site.settings.update",
    aggregateId: "00000000-0000-0000-0000-000000000001",
    aggregateVersion: 1,
    occurredAt: new Date().toISOString(),
    payload: {
      messengerPage: "https://www.facebook.com/meatbondfoods",
      whatsappNumber: "01585448992",
      showChatButton: false,
      contactEmail: "meatbondfoods@gmail.com",
      contactPhone: "01585448992",
    },
  };
  const rawBody = JSON.stringify(payload);

  const badSig = await processSiteSettingsSyncEvent(
    rawBody,
    { signature: "v1=deadbeef", timestamp: String(Math.floor(Date.now() / 1000)), keyId: "k1" },
    { keys: KEYS, db: makeSettingsApplier(db) },
  );
  assert.equal(badSig.status, 401);

  const okRes = await processSiteSettingsSyncEvent(rawBody, sign(rawBody), {
    keys: KEYS,
    db: makeSettingsApplier(db),
  });
  assert.equal(okRes.status, 200);
  assert.equal(okRes.changed, true);

  await db.exec("set role anon");
  try {
    const row = (await db.query<any>(`select show_chat_button, messenger_page, whatsapp_number, contact_email from public.web_site_settings`)).rows[0];
    assert.equal(row.show_chat_button, false);
    assert.equal(row.messenger_page, "https://www.facebook.com/meatbondfoods");
    assert.equal(row.whatsapp_number, "01585448992");
    assert.equal(row.contact_email, "meatbondfoods@gmail.com");

    await assert.rejects(
      () => db.query(`update public.web_site_settings set show_chat_button = true`),
      /permission denied/,
    );
    await assert.rejects(
      () => db.query(`select public.apply_site_settings_event('{}'::jsonb)`),
      /permission denied/,
    );
  } finally {
    await db.exec("reset role");
  }

  // Rollback and re-apply 109 cleanly
  await db.exec(mig("109_site_settings_rollback.sql"));
  await db.exec(mig("109_site_settings.sql"));
});
