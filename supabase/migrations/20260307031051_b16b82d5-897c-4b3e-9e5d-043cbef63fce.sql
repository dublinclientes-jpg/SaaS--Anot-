
-- Fix: Convert v_storefront_customers to security_invoker
DROP VIEW IF EXISTS public.v_storefront_customers;

CREATE OR REPLACE VIEW public.v_storefront_customers
WITH (security_invoker = true) AS
SELECT id, store_id, name, phone, address, created_at
FROM public.customers;
