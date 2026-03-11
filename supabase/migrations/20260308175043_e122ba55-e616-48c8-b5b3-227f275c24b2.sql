-- =====================================================
-- FASE 5: Analytics Aggregation RPCs
-- Eliminate client-side aggregation and 1000-row limit
-- =====================================================

-- 1. Daily aggregated analytics (replaces fetching all orders)
CREATE OR REPLACE FUNCTION get_daily_analytics(
  p_store_id uuid,
  p_start_date timestamptz,
  p_end_date timestamptz
)
RETURNS TABLE (
  day date,
  total_revenue numeric,
  total_orders bigint,
  avg_ticket numeric,
  unique_customers bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    date_trunc('day', created_at)::date AS day,
    COALESCE(SUM(total), 0) AS total_revenue,
    COUNT(*) AS total_orders,
    CASE WHEN COUNT(*) > 0 THEN ROUND(SUM(total) / COUNT(*), 2) ELSE 0 END AS avg_ticket,
    COUNT(DISTINCT customer_phone) AS unique_customers
  FROM orders
  WHERE store_id = p_store_id
    AND created_at >= p_start_date
    AND created_at <= p_end_date
    AND status != 'canceled'
    AND is_store_owner(auth.uid(), p_store_id)
  GROUP BY date_trunc('day', created_at)::date
  ORDER BY day;
$$;

-- 2. Hourly distribution (for peak hours analysis)
CREATE OR REPLACE FUNCTION get_hourly_distribution(
  p_store_id uuid,
  p_start_date timestamptz,
  p_end_date timestamptz
)
RETURNS TABLE (
  hour_of_day int,
  total_orders bigint,
  total_revenue numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    EXTRACT(HOUR FROM created_at)::int AS hour_of_day,
    COUNT(*) AS total_orders,
    COALESCE(SUM(total), 0) AS total_revenue
  FROM orders
  WHERE store_id = p_store_id
    AND created_at >= p_start_date
    AND created_at <= p_end_date
    AND status != 'canceled'
    AND is_store_owner(auth.uid(), p_store_id)
  GROUP BY EXTRACT(HOUR FROM created_at)::int
  ORDER BY hour_of_day;
$$;

-- 3. Order type distribution
CREATE OR REPLACE FUNCTION get_order_type_distribution(
  p_store_id uuid,
  p_start_date timestamptz,
  p_end_date timestamptz
)
RETURNS TABLE (
  order_type text,
  total_orders bigint,
  total_revenue numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(order_type, 'unknown') AS order_type,
    COUNT(*) AS total_orders,
    COALESCE(SUM(total), 0) AS total_revenue
  FROM orders
  WHERE store_id = p_store_id
    AND created_at >= p_start_date
    AND created_at <= p_end_date
    AND status != 'canceled'
    AND is_store_owner(auth.uid(), p_store_id)
  GROUP BY order_type;
$$;

-- 4. Summary metrics with comparison period (for dashboard cards)
CREATE OR REPLACE FUNCTION get_analytics_summary(
  p_store_id uuid,
  p_start_date timestamptz,
  p_end_date timestamptz,
  p_comp_start_date timestamptz,
  p_comp_end_date timestamptz
)
RETURNS TABLE (
  total_revenue numeric,
  total_orders bigint,
  avg_ticket numeric,
  unique_customers bigint,
  prev_revenue numeric,
  prev_orders bigint,
  prev_avg_ticket numeric,
  prev_customers bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH current_period AS (
    SELECT
      COALESCE(SUM(total), 0) AS revenue,
      COUNT(*) AS orders,
      CASE WHEN COUNT(*) > 0 THEN ROUND(SUM(total) / COUNT(*), 2) ELSE 0 END AS avg_ticket,
      COUNT(DISTINCT customer_phone) AS customers
    FROM orders
    WHERE store_id = p_store_id
      AND created_at >= p_start_date
      AND created_at <= p_end_date
      AND status != 'canceled'
  ),
  comparison_period AS (
    SELECT
      COALESCE(SUM(total), 0) AS revenue,
      COUNT(*) AS orders,
      CASE WHEN COUNT(*) > 0 THEN ROUND(SUM(total) / COUNT(*), 2) ELSE 0 END AS avg_ticket,
      COUNT(DISTINCT customer_phone) AS customers
    FROM orders
    WHERE store_id = p_store_id
      AND created_at >= p_comp_start_date
      AND created_at <= p_comp_end_date
      AND status != 'canceled'
  )
  SELECT
    c.revenue, c.orders, c.avg_ticket, c.customers,
    p.revenue, p.orders, p.avg_ticket, p.customers
  FROM current_period c, comparison_period p
  WHERE is_store_owner(auth.uid(), p_store_id);
$$;
