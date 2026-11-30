-- =====================================================================
-- MIGRATION 109 (WEBSITE SUPABASE): ERP-synced messaging & contact settings
-- TARGET: the Website Supabase project (never the ERP project).
--
-- Holds the live storefront settings pushed from ERP Website Management:
--   * messenger_page   Facebook Page URL or Page ID
--   * whatsapp_number  WhatsApp contact number
--   * show_chat_button Show/hide the floating storefront chat button
--   * contact_email    Public shop email
--   * contact_phone    Public shop phone
-- Public readers (anon, authenticated) can only SELECT; only service_role
-- (via apply_site_settings_event) can write.
-- Rollback: supabase/migrations/109_site_settings_rollback.sql
-- =====================================================================
BEGIN;

CREATE TABLE IF NOT EXISTS public.web_site_settings (
  id                BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  messenger_page    TEXT NOT NULL DEFAULT 'https://www.facebook.com/meatbondfoods',
  whatsapp_number   TEXT NOT NULL DEFAULT '01585448992',
  show_chat_button  BOOLEAN NOT NULL DEFAULT TRUE,
  contact_email     TEXT NOT NULL DEFAULT 'meatbondfoods@gmail.com',
  contact_phone     TEXT NOT NULL DEFAULT '01585448992',
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.web_site_settings (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.web_site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS web_site_settings_read ON public.web_site_settings;
CREATE POLICY web_site_settings_read ON public.web_site_settings FOR SELECT TO anon, authenticated USING (TRUE);

REVOKE ALL ON public.web_site_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.web_site_settings TO anon, authenticated;
GRANT ALL ON public.web_site_settings TO service_role;

CREATE OR REPLACE FUNCTION public.apply_site_settings_event(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_messenger TEXT := COALESCE(p_payload ->> 'messengerPage', 'https://www.facebook.com/meatbondfoods');
  v_whatsapp  TEXT := COALESCE(p_payload ->> 'whatsappNumber', '01585448992');
  v_show      BOOLEAN := COALESCE((p_payload ->> 'showChatButton')::BOOLEAN, TRUE);
  v_email     TEXT := COALESCE(p_payload ->> 'contactEmail', 'meatbondfoods@gmail.com');
  v_phone     TEXT := COALESCE(p_payload ->> 'contactPhone', '01585448992');
BEGIN
  INSERT INTO public.web_site_settings (
    id, messenger_page, whatsapp_number, show_chat_button, contact_email, contact_phone, updated_at
  ) VALUES (
    TRUE, v_messenger, v_whatsapp, v_show, v_email, v_phone, now()
  )
  ON CONFLICT (id) DO UPDATE SET
    messenger_page   = EXCLUDED.messenger_page,
    whatsapp_number  = EXCLUDED.whatsapp_number,
    show_chat_button = EXCLUDED.show_chat_button,
    contact_email    = EXCLUDED.contact_email,
    contact_phone    = EXCLUDED.contact_phone,
    updated_at       = now();

  RETURN jsonb_build_object('status', 'applied');
END;
$$;

REVOKE ALL ON FUNCTION public.apply_site_settings_event(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_site_settings_event(JSONB) TO service_role;

COMMIT;
