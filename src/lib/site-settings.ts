import "server-only";
import { unstable_noStore as noStore } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { pageContent } from "./content/server";
import type { ContentMap } from "./content/schema";

export type ResolvedSiteSettings = ContentMap["site"];

interface DbSiteSettingsRow {
  messenger_page: string | null;
  whatsapp_number: string | null;
  show_chat_button: boolean | null;
  contact_email: string | null;
  contact_phone: string | null;
}

export function mergeSiteSettingsRow(base: ContentMap["site"], row: DbSiteSettingsRow | null): ResolvedSiteSettings {
  if (!row) return base;
  const messengerPage = row.messenger_page !== null ? row.messenger_page : base.messengerPage;
  const facebook =
    messengerPage && /^https:\/\/(www\.)?(facebook|fb)\.com\//i.test(messengerPage)
      ? messengerPage
      : base.facebook;
  return {
    ...base,
    messengerPage,
    whatsapp: row.whatsapp_number !== null ? row.whatsapp_number : base.whatsapp,
    showChatButton: typeof row.show_chat_button === "boolean" ? row.show_chat_button : base.showChatButton,
    email: row.contact_email !== null ? row.contact_email : base.email,
    phone: row.contact_phone !== null ? row.contact_phone : base.phone,
    facebook,
  };
}

/**
 * Reads published site & messaging settings, preferring live ERP-synced settings in
 * `public.web_site_settings` when Website Supabase is configured, and falling back to
 * the storefront defaults/admin content cleanly.
 */
export async function getResolvedSiteSettings(): Promise<ResolvedSiteSettings> {
  try {
    noStore();
  } catch {
    // Safe outside Next.js request lifecycle (e.g. unit tests)
  }

  const base = await pageContent("site");
  const isTest = process.env.NODE_ENV === "test" || process.env.npm_lifecycle_event === "test";
  const url = isTest ? "" : process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const key = isTest ? "" : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  if (!url || !key) return base;

  try {
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
    const { data, error } = await db
      .from("web_site_settings")
      .select("messenger_page,whatsapp_number,show_chat_button,contact_email,contact_phone")
      .eq("id", true)
      .maybeSingle();

    if (error || !data) return base;
    return mergeSiteSettingsRow(base, data as DbSiteSettingsRow);
  } catch {
    return base;
  }
}
