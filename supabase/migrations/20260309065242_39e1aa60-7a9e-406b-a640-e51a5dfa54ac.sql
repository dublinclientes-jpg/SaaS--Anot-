
-- ============================================
-- MULTI-TENANT SECURITY HARDENING v3
-- ============================================

-- 1. STORES: Remove anon direct access (force v_public_stores)
DROP POLICY IF EXISTS "Public reads active stores limited" ON stores;

-- 2. ORDERS: Fix anon policy  
DROP POLICY IF EXISTS "Anon can read own orders by phone" ON orders;

-- Create storefront-safe orders view
CREATE OR REPLACE VIEW public.v_storefront_orders
WITH (security_invoker = on) AS
SELECT id, store_id, order_number, customer_name, customer_phone,
  order_type, status, items, subtotal, delivery_fee, discount, total,
  payment_method, notes, created_at, updated_at, table_id
FROM orders;

-- RPC for storefront order history
CREATE OR REPLACE FUNCTION public.get_customer_orders(
  p_store_id uuid, p_customer_phone text
) RETURNS SETOF orders
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT * FROM orders
  WHERE store_id = p_store_id
    AND customer_phone IS NOT NULL
    AND (
      regexp_replace(customer_phone, '\D', '', 'g') = regexp_replace(p_customer_phone, '\D', '', 'g')
      OR customer_phone ILIKE '%' || regexp_replace(p_customer_phone, '\D', '', 'g') || '%'
    )
  ORDER BY created_at DESC LIMIT 50;
$$;

-- RPC for order tracking page
CREATE OR REPLACE FUNCTION public.get_order_tracking(p_order_number integer)
RETURNS TABLE(
  id uuid, store_id uuid, order_number integer,
  customer_name text, customer_phone text, order_type text,
  status text, items jsonb, subtotal numeric, delivery_fee numeric,
  discount numeric, total numeric, address jsonb,
  payment_method text, notes text,
  created_at timestamptz, updated_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT o.id, o.store_id, o.order_number,
    o.customer_name, o.customer_phone, o.order_type,
    o.status, o.items, o.subtotal, o.delivery_fee,
    o.discount, o.total, o.address,
    o.payment_method, o.notes, o.created_at, o.updated_at
  FROM orders o WHERE o.order_number = p_order_number LIMIT 1;
$$;

-- 3. PUSH_SUBSCRIPTIONS: Restrict SELECT (no store_id, use order_id join)
DROP POLICY IF EXISTS "Anyone can read push subscriptions" ON push_subscriptions;
CREATE POLICY "Authenticated can read push subscriptions via order"
  ON push_subscriptions FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = push_subscriptions.order_id
      AND is_store_owner(auth.uid(), o.store_id)
  ));

-- 4. V_SAFE_STORE_STAFF: Without CPF, with security_invoker
DROP VIEW IF EXISTS v_safe_store_staff CASCADE;
CREATE VIEW public.v_safe_store_staff
WITH (security_invoker = on) AS
SELECT id, store_id, name, role, is_active, created_at, updated_at
FROM store_staff;

-- 5. V_STOREFRONT_CUSTOMERS: security_invoker
DROP VIEW IF EXISTS v_storefront_customers CASCADE;
CREATE VIEW public.v_storefront_customers
WITH (security_invoker = on) AS
SELECT id, store_id, name, phone, address, created_at
FROM customers;

-- 6. V_ORDER_TRACKING: security_invoker, safe columns
DROP VIEW IF EXISTS v_order_tracking CASCADE;
CREATE VIEW public.v_order_tracking
WITH (security_invoker = on) AS
SELECT id, store_id, order_number, status, order_type, created_at, updated_at
FROM orders;

-- 7. ATOMIC COUPON INCREMENT
CREATE OR REPLACE FUNCTION public.increment_coupon_usage(
  p_coupon_id uuid, p_store_id uuid, p_customer_phone text, p_order_id uuid
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_coupon RECORD; v_usage_count integer;
  v_clean_phone text;
BEGIN
  v_clean_phone := regexp_replace(p_customer_phone, '\D', '', 'g');
  SELECT * INTO v_coupon FROM coupons
    WHERE id = p_coupon_id AND store_id = p_store_id FOR UPDATE;
  IF NOT FOUND OR NOT v_coupon.is_active THEN RETURN false; END IF;
  IF v_coupon.max_uses IS NOT NULL AND v_coupon.uses_count >= v_coupon.max_uses THEN
    RETURN false;
  END IF;
  IF v_coupon.max_uses_per_customer IS NOT NULL THEN
    SELECT COUNT(*) INTO v_usage_count FROM coupon_usages
      WHERE coupon_id = p_coupon_id
        AND regexp_replace(customer_phone, '\D', '', 'g') = v_clean_phone;
    IF v_usage_count >= v_coupon.max_uses_per_customer THEN RETURN false; END IF;
  END IF;
  UPDATE coupons SET uses_count = uses_count + 1 WHERE id = p_coupon_id;
  INSERT INTO coupon_usages (coupon_id, store_id, customer_phone, order_id)
    VALUES (p_coupon_id, p_store_id, v_clean_phone, p_order_id);
  RETURN true;
END;
$$;
