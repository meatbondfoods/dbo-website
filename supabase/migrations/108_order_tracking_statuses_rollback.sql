-- Rollback for 108. Refuses to run while any order holds a status that the old constraint does not allow.
BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.web_orders
              WHERE status IN ('confirmed', 'processing', 'ready', 'dispatched', 'delivered')) THEN
    RAISE EXCEPTION 'Cannot roll back 108: some orders are already confirmed/processing/ready/dispatched/delivered.';
  END IF;
END $$;

ALTER TABLE public.web_orders DROP CONSTRAINT IF EXISTS web_orders_status_check;
ALTER TABLE public.web_orders
  ADD CONSTRAINT web_orders_status_check
  CHECK (status IN ('pending_confirmation', 'accepted', 'on_hold', 'rejected', 'cancelled'));

COMMIT;
