
-- ============================================
-- PERFORMANCE: INDEXES + RPCs FOR SCALE
-- ============================================

-- 1. COMPOSITE INDEXES for hot query patterns
CREATE INDEX IF NOT EXISTS idx_orders_store_status ON orders (store_id, status) WHERE status NOT IN ('completed', 'canceled');
CREATE INDEX IF NOT EXISTS idx_orders_store_created ON orders (store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders (order_number);
CREATE INDEX IF NOT EXISTS idx_orders_store_phone ON orders (store_id, customer_phone);
CREATE INDEX IF NOT EXISTS idx_products_store_available ON products (store_id, display_order) WHERE is_available = true;
CREATE INDEX IF NOT EXISTS idx_coupon_usages_coupon_phone ON coupon_usages (coupon_id, customer_phone);
CREATE INDEX IF NOT EXISTS idx_customer_points_store_phone ON customer_points (store_id, customer_phone);
CREATE INDEX IF NOT EXISTS idx_point_transactions_order ON point_transactions (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reviews_store ON reviews (store_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_stores_slug ON stores (slug) WHERE slug IS NOT NULL;

-- 2. RPC: Dashboard stats (replaces 6 client queries with 1)
CREATE OR REPLACE FUNCTION public.get_dashboard_stats(p_store_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_today timestamptz := date_trunc('day', now());
  v_yesterday timestamptz := v_today - interval '1 day';
  v_result jsonb;
  v_today_orders integer; v_today_revenue numeric;
  v_yesterday_orders integer; v_yesterday_revenue numeric;
  v_pending_orders integer; v_total_products integer;
BEGIN
  IF NOT is_store_owner(auth.uid(), p_store_id) THEN RETURN '{}'::jsonb; END IF;
  SELECT COUNT(*), COALESCE(SUM(total), 0) INTO v_today_orders, v_today_revenue
    FROM orders WHERE store_id = p_store_id AND created_at >= v_today;
  SELECT COUNT(*), COALESCE(SUM(total), 0) INTO v_yesterday_orders, v_yesterday_revenue
    FROM orders WHERE store_id = p_store_id AND created_at >= v_yesterday AND created_at < v_today;
  SELECT COUNT(*) INTO v_pending_orders
    FROM orders WHERE store_id = p_store_id AND status IN ('pending', 'confirmed', 'preparing');
  SELECT COUNT(*) INTO v_total_products FROM products WHERE store_id = p_store_id;
  RETURN jsonb_build_object(
    'today_orders', v_today_orders, 'today_revenue', v_today_revenue,
    'yesterday_orders', v_yesterday_orders, 'yesterday_revenue', v_yesterday_revenue,
    'pending_orders', v_pending_orders, 'total_products', v_total_products
  );
END;
$$;

-- 3. RPC: Top products (replaces downloading all order items client-side)
CREATE OR REPLACE FUNCTION public.get_top_products(
  p_store_id uuid, p_days integer DEFAULT 30, p_limit integer DEFAULT 5
)
RETURNS TABLE(product_name text, total_quantity bigint, total_revenue numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT is_store_owner(auth.uid(), p_store_id) THEN RETURN; END IF;
  RETURN QUERY
  SELECT item->>'name' AS product_name,
    SUM((item->>'quantity')::int)::bigint AS total_quantity,
    SUM(((item->>'quantity')::int * (item->>'price')::numeric))::numeric AS total_revenue
  FROM orders, jsonb_array_elements(items) AS item
  WHERE store_id = p_store_id AND status != 'canceled'
    AND created_at >= now() - (p_days || ' days')::interval
    AND item->>'name' IS NOT NULL
  GROUP BY item->>'name'
  ORDER BY total_quantity DESC LIMIT p_limit;
END;
$$;

-- 4. RPC: Recent orders (lightweight)
CREATE OR REPLACE FUNCTION public.get_recent_orders(p_store_id uuid, p_limit integer DEFAULT 5)
RETURNS TABLE(id uuid, order_number integer, customer_name text, total numeric, status text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT o.id, o.order_number, o.customer_name, o.total, o.status, o.created_at
  FROM orders o WHERE o.store_id = p_store_id AND is_store_owner(auth.uid(), p_store_id)
  ORDER BY o.created_at DESC LIMIT p_limit;
$$;
