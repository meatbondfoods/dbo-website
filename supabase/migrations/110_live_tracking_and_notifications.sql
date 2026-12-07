-- =====================================================================
-- MIGRATION 110 (WEBSITE SUPABASE): Live Tracking Columns & Customer Notifications
-- TARGET: Website Supabase (never the ERP project).
-- Adds:
--   * step_timestamps, rider_id, rider_name, rider_phone, vehicle_number,
--     delivery_number, delivery_date on public.web_orders
--   * public.web_order_notifications (deduplicated customer notification log)
-- Rollback: supabase/migrations/110_live_tracking_and_notifications_rollback.sql
-- =====================================================================
BEGIN;

ALTER TABLE public.web_orders
  ADD COLUMN IF NOT EXISTS step_timestamps  JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS rider_id         UUID,
  ADD COLUMN IF NOT EXISTS rider_name       TEXT,
  ADD COLUMN IF NOT EXISTS rider_phone      TEXT,
  ADD COLUMN IF NOT EXISTS vehicle_number   TEXT,
  ADD COLUMN IF NOT EXISTS delivery_number  TEXT,
  ADD COLUMN IF NOT EXISTS delivery_date    DATE;

CREATE TABLE IF NOT EXISTS public.web_order_notifications (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_ref      TEXT NOT NULL,
  status         TEXT NOT NULL,
  channel        TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'push')),
  recipient      TEXT,
  message        TEXT NOT NULL,
  delivery_state TEXT NOT NULL CHECK (delivery_state IN ('sent', 'skipped', 'failed')),
  error_message  TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_web_order_notifications_dedupe
  ON public.web_order_notifications (order_ref, status, channel);
CREATE INDEX IF NOT EXISTS idx_web_order_notifications_order_ref
  ON public.web_order_notifications (order_ref, created_at DESC);

ALTER TABLE public.web_order_notifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.web_order_notifications FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.web_order_notifications TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
