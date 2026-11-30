-- Rollback for Website Migration 109 (site settings).
BEGIN;

DROP FUNCTION IF EXISTS public.apply_site_settings_event(JSONB);
DROP POLICY IF EXISTS web_site_settings_read ON public.web_site_settings;
DROP TABLE IF EXISTS public.web_site_settings;

COMMIT;
