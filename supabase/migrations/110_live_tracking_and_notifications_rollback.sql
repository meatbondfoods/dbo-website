-- Rollback for Website Migration 110 (live tracking & notifications).
BEGIN;

DROP TABLE IF EXISTS public.web_order_notifications;

ALTER TABLE public.web_orders
  DROP COLUMN IF EXISTS delivery_date,
  DROP COLUMN IF EXISTS delivery_number,
  DROP COLUMN IF EXISTS vehicle_number,
  DROP COLUMN IF EXISTS rider_phone,
  DROP COLUMN IF EXISTS rider_name,
  DROP COLUMN IF EXISTS rider_id,
  DROP COLUMN IF EXISTS step_timestamps;

COMMIT;
