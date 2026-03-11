
-- ============================================
-- RFM CUSTOMER ANALYTICS RPC
-- ============================================

-- RPC: Get RFM segmentation for all customers of a store
CREATE OR REPLACE FUNCTION public.get_customer_rfm(p_store_id uuid)
RETURNS TABLE(
  customer_phone text,
  customer_name text,
  total_orders bigint,
  total_spent numeric,
  last_order_at timestamptz,
  days_since_last_order integer,
  avg_ticket numeric,
  rfm_segment text
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT is_store_owner(auth.uid(), p_store_id) THEN RETURN; END IF;

  RETURN QUERY
  WITH customer_stats AS (
    SELECT
      o.customer_phone,
      o.customer_name,
      COUNT(*)::bigint AS total_orders,
      COALESCE(SUM(o.total), 0)::numeric AS total_spent,
      MAX(o.created_at) AS last_order_at,
      EXTRACT(DAY FROM now() - MAX(o.created_at))::integer AS days_since,
      ROUND(COALESCE(AVG(o.total), 0), 2)::numeric AS avg_ticket
    FROM orders o
    WHERE o.store_id = p_store_id AND o.status != 'canceled'
    GROUP BY o.customer_phone, o.customer_name
  ),
  rfm_scores AS (
    SELECT cs.*,
      NTILE(5) OVER (ORDER BY cs.days_since DESC) AS r_score,
      NTILE(5) OVER (ORDER BY cs.total_orders ASC) AS f_score,
      NTILE(5) OVER (ORDER BY cs.total_spent ASC) AS m_score
    FROM customer_stats cs
  )
  SELECT
    rs.customer_phone,
    rs.customer_name,
    rs.total_orders,
    rs.total_spent,
    rs.last_order_at,
    rs.days_since AS days_since_last_order,
    rs.avg_ticket,
    CASE
      WHEN rs.r_score >= 4 AND rs.f_score >= 4 THEN 'champion'
      WHEN rs.r_score >= 4 AND rs.f_score >= 2 THEN 'loyal'
      WHEN rs.r_score >= 4 AND rs.f_score = 1 THEN 'new'
      WHEN rs.r_score >= 3 AND rs.f_score >= 3 THEN 'potential'
      WHEN rs.r_score = 2 AND rs.f_score >= 3 THEN 'at_risk'
      WHEN rs.r_score = 1 AND rs.f_score >= 3 THEN 'lost_high_value'
      WHEN rs.r_score <= 2 AND rs.f_score <= 2 THEN 'hibernating'
      ELSE 'need_attention'
    END AS rfm_segment
  FROM rfm_scores rs
  ORDER BY rs.total_spent DESC;
END;
$$;

-- RPC: Get aggregated RFM summary counts
CREATE OR REPLACE FUNCTION public.get_rfm_summary(p_store_id uuid)
RETURNS TABLE(segment text, customer_count bigint, total_revenue numeric, avg_ticket numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT is_store_owner(auth.uid(), p_store_id) THEN RETURN; END IF;

  RETURN QUERY
  SELECT
    r.rfm_segment AS segment,
    COUNT(*)::bigint AS customer_count,
    SUM(r.total_spent)::numeric AS total_revenue,
    ROUND(AVG(r.avg_ticket), 2)::numeric AS avg_ticket
  FROM get_customer_rfm(p_store_id) r
  GROUP BY r.rfm_segment
  ORDER BY total_revenue DESC;
END;
$$;
