
-- ============================================================
-- Phase 4: Performance indexes for critical query paths
-- ============================================================

-- Orders: filtered by store_id + status (used on dashboard, pending count, kanban)
CREATE INDEX IF NOT EXISTS idx_orders_store_status 
  ON public.orders (store_id, status);

-- Orders: filtered by store_id + created_at (analytics, daily stats)
CREATE INDEX IF NOT EXISTS idx_orders_store_created 
  ON public.orders (store_id, created_at DESC);

-- Orders: customer lookup (order history, RFM)
CREATE INDEX IF NOT EXISTS idx_orders_store_phone 
  ON public.orders (store_id, customer_phone);

-- Products: filtered by store_id + category_id (menu listing)
CREATE INDEX IF NOT EXISTS idx_products_store_category 
  ON public.products (store_id, category_id) WHERE is_available = true;

-- Categories: filtered by store_id + active (storefront menu)
CREATE INDEX IF NOT EXISTS idx_categories_store_active 
  ON public.categories (store_id, display_order) WHERE is_active = true;

-- Order status history: lookup by order
CREATE INDEX IF NOT EXISTS idx_order_status_history_order 
  ON public.order_status_history (order_id, changed_at DESC);

-- Customer points: lookup for loyalty
CREATE INDEX IF NOT EXISTS idx_customer_points_store_phone 
  ON public.customer_points (store_id, customer_phone);

-- Coupon usages: validation lookup
CREATE INDEX IF NOT EXISTS idx_coupon_usages_coupon_phone 
  ON public.coupon_usages (coupon_id, customer_phone);

-- Audit logs: filtered by store + date
CREATE INDEX IF NOT EXISTS idx_audit_logs_store_created 
  ON public.audit_logs (store_id, created_at DESC);

-- Inventory products: stock alerts
CREATE INDEX IF NOT EXISTS idx_inventory_stock_alert 
  ON public.inventory_products (store_id, stock_quantity) 
  WHERE is_active = true AND min_stock_alert IS NOT NULL;
