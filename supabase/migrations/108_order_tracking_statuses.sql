-- 108: let web_orders.status carry every step the ERP reports, so customer tracking can follow the ERP.
-- Migration 103 only allowed pending_confirmation, accepted, on_hold, rejected, cancelled, so an ERP update to
-- confirmed / processing / ready / dispatched / delivered was refused by the database.
-- Safe to re-run. No order data is changed.
BEGIN;

DO $$
DECLARE
  v_name TEXT;
BEGIN
  FOR v_name IN
    SELECT c.conname
      FROM pg_constraint c
     WHERE c.conrelid = 'public.web_orders'::regclass
       AND c.contype = 'c'
       AND pg_get_constraintdef(c.oid) ILIKE '%status%pending_confirmation%'
       AND pg_get_constraintdef(c.oid) NOT ILIKE '%payment_status%'
  LOOP
    EXECUTE format('ALTER TABLE public.web_orders DROP CONSTRAINT %I', v_name);
  END LOOP;
END $$;

ALTER TABLE public.web_orders DROP CONSTRAINT IF EXISTS web_orders_status_check;
ALTER TABLE public.web_orders
  ADD CONSTRAINT web_orders_status_check
  CHECK (status IN (
    'pending_confirmation', 'accepted', 'confirmed', 'processing', 'ready',
    'dispatched', 'delivered', 'on_hold', 'rejected', 'cancelled'
  ));

NOTIFY pgrst, 'reload schema';

COMMIT;
