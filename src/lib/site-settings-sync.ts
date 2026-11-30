import { z } from "zod";
import { verifyHmacSignature } from "./server-hmac.ts";
import type { SigningKey } from "./sync-config.ts";

export const siteSettingsPayloadSchema = z.object({
  messengerPage: z
    .string()
    .trim()
    .max(240)
    .refine(
      (s) =>
        s === "" ||
        (!/^(javascript|data|vbscript):/i.test(s) &&
          !/^http:\/\//i.test(s) &&
          !/\s/.test(s) &&
          (!s.includes("://") || /^https:\/\//i.test(s))),
      "Invalid Messenger Page ID/URL",
    ),
  whatsappNumber: z.string().trim().max(30),
  showChatButton: z.boolean(),
  contactEmail: z.union([z.literal(""), z.string().trim().email().max(120)]).optional(),
  contactPhone: z.string().trim().max(30).optional(),
  timestamp: z.string().optional(),
});

export type SiteSettingsPayload = z.infer<typeof siteSettingsPayloadSchema>;

export interface SiteSettingsApplier {
  rpc(
    fn: "apply_site_settings_event",
    args: { p_payload: SiteSettingsPayload },
  ): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

export interface SiteSettingsSyncHeaders {
  signature?: string | null;
  timestamp?: string | null;
  keyId?: string | null;
}

export interface SiteSettingsSyncResult {
  status: number;
  changed: boolean;
  data: Record<string, unknown>;
}

function verify(rawBody: string, headers: SiteSettingsSyncHeaders, keys: SigningKey[]): { valid: boolean; reason?: string } {
  const candidates = headers.keyId ? keys.filter((k) => k.keyId === headers.keyId) : keys;
  if (candidates.length === 0) return { valid: false, reason: "Unknown key id" };
  let last: string | undefined;
  for (const k of candidates) {
    const r = verifyHmacSignature(rawBody, k.secret, headers.timestamp ?? null, headers.signature ?? null);
    if (r.valid) return r;
    last = r.reason;
  }
  return { valid: false, reason: last };
}

export async function processSiteSettingsSyncEvent(
  rawBody: string,
  headers: SiteSettingsSyncHeaders,
  deps: { keys: SigningKey[]; db: SiteSettingsApplier },
): Promise<SiteSettingsSyncResult> {
  const auth = verify(rawBody, headers, deps.keys);
  if (!auth.valid) {
    return { status: 401, changed: false, data: { error: `Unauthorized: ${auth.reason || "Invalid signature"}` } };
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return { status: 400, changed: false, data: { error: "Malformed JSON" } };
  }

  const candidatePayload =
    json && typeof json === "object" && "payload" in json
      ? (json as Record<string, unknown>).payload
      : json;

  const parsed = siteSettingsPayloadSchema.safeParse(candidatePayload);
  if (!parsed.success) {
    return { status: 422, changed: false, data: { error: "Invalid site settings payload", details: parsed.error.flatten() } };
  }

  const { error } = await deps.db.rpc("apply_site_settings_event", { p_payload: parsed.data });
  if (error) {
    console.error("[site-settings] apply_site_settings_event failed:", error.message);
    return { status: 500, changed: false, data: { error: "Could not apply site settings" } };
  }

  return {
    status: 200,
    changed: true,
    data: {
      ok: true,
      status: "applied",
      showChatButton: parsed.data.showChatButton,
    },
  };
}
