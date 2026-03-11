
-- =====================================================
-- FASE 7: Clean up redundant RLS policies
-- Tables with ALL policy + duplicate granular policies
-- The ALL policy already covers SELECT/INSERT/UPDATE/DELETE
-- Keeping granular policies causes RESTRICTIVE AND conflicts
-- =====================================================

-- ─── BANNERS ───
DROP POLICY IF EXISTS "Store owners can delete banners" ON public.banners;
DROP POLICY IF EXISTS "Store owners can insert banners" ON public.banners;
DROP POLICY IF EXISTS "Store owners can update banners" ON public.banners;

-- ─── CATEGORIES ───
DROP POLICY IF EXISTS "Store owners can delete categories" ON public.categories;
DROP POLICY IF EXISTS "Store owners can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Store owners can update categories" ON public.categories;

-- ─── COUPONS ───
DROP POLICY IF EXISTS "Store owners can delete coupons" ON public.coupons;
DROP POLICY IF EXISTS "Store owners can insert coupons" ON public.coupons;
DROP POLICY IF EXISTS "Store owners can update coupons" ON public.coupons;

-- ─── DELIVERY_AREAS ───
-- Has ALL + granular SELECT/INSERT/UPDATE/DELETE
DROP POLICY IF EXISTS "Store owners can delete delivery_areas" ON public.delivery_areas;
DROP POLICY IF EXISTS "Store owners can insert delivery_areas" ON public.delivery_areas;
DROP POLICY IF EXISTS "Store owners can update delivery_areas" ON public.delivery_areas;
DROP POLICY IF EXISTS "Store owners can select delivery_areas" ON public.delivery_areas;

-- ─── PAYMENT_METHODS ───
DROP POLICY IF EXISTS "Store owners can delete payment_methods" ON public.payment_methods;
DROP POLICY IF EXISTS "Store owners can insert payment_methods" ON public.payment_methods;
DROP POLICY IF EXISTS "Store owners can update payment_methods" ON public.payment_methods;
DROP POLICY IF EXISTS "Store owners can select payment_methods" ON public.payment_methods;

-- ─── FLOW_CONFIGURATIONS ───
DROP POLICY IF EXISTS "Store owners can delete flow configurations" ON public.flow_configurations;
DROP POLICY IF EXISTS "Store owners can insert flow configurations" ON public.flow_configurations;
DROP POLICY IF EXISTS "Store owners can update flow configurations" ON public.flow_configurations;

-- ─── MENSAGENS_AUTOMATICAS_WHATSAPP ───
-- Has TWO ALL policies (duplicate), drop the legacy one
DROP POLICY IF EXISTS "Store owners manage auto messages" ON public.mensagens_automaticas_whatsapp;

-- ─── HISTORICO_WHATSAPP_PEDIDO ───
-- Has ALL + duplicate SELECT, drop the legacy SELECT
DROP POLICY IF EXISTS "Store owners read their whatsapp history" ON public.historico_whatsapp_pedido;

-- ─── COUPON_USAGES ───
-- Has ALL + duplicate UPDATE, drop the duplicate
DROP POLICY IF EXISTS "Users can update coupon usages for their store" ON public.coupon_usages;

-- ─── INVENTORY_MOVEMENTS ───
-- Has ALL + duplicate UPDATE
DROP POLICY IF EXISTS "Users can update inventory movements for their store" ON public.inventory_movements;

-- ─── FINANCIAL_TRANSACTIONS ───
-- Has ALL (Owners manage finances) + granular INSERT/UPDATE/DELETE using profiles subquery
DROP POLICY IF EXISTS "Users can create financial transactions for their store" ON public.financial_transactions;
DROP POLICY IF EXISTS "Users can delete their store financial transactions" ON public.financial_transactions;
DROP POLICY IF EXISTS "Users can update their store financial transactions" ON public.financial_transactions;

-- ─── FINANCIAL_CATEGORIES ───
-- Has ALL + duplicate SELECT
DROP POLICY IF EXISTS "Users can view their store financial categories" ON public.financial_categories;

-- ─── CUSTOMERS ───
-- Has ALL (Owners manage customers) + duplicate granular DELETE/UPDATE
DROP POLICY IF EXISTS "Store owners can delete their customers" ON public.customers;
DROP POLICY IF EXISTS "Store owners can update their customers" ON public.customers;

-- ─── ORDER_STATUS_HISTORY ───
-- The authenticated SELECT is too broad, replace with store-scoped check
DROP POLICY IF EXISTS "Authenticated users read order status history" ON public.order_status_history;

-- ─── ITEM_OPTION_OVERRIDES ───
-- Has granular INSERT/UPDATE/DELETE/SELECT using profiles subquery
-- Keep the public SELECT and store owner management via profiles
-- But the owner SELECT is redundant with public SELECT for active stores
DROP POLICY IF EXISTS "Store owners can view overrides" ON public.item_option_overrides;
