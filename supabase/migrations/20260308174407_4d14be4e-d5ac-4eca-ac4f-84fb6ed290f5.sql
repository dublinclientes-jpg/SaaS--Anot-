-- =====================================================
-- FASE 4: HARDENING DE RLS POLICIES
-- Corrige vulnerabilidades críticas de segurança
-- =====================================================

-- ============ 1. ORDERS: Remover "OR true" ============
-- Drop the permissive policy that leaks all orders
DROP POLICY IF EXISTS "Orders readable for tracking and owners" ON orders;

-- New policy: owners + super_admin can read their store orders
CREATE POLICY "Store owners can read orders"
  ON orders FOR SELECT TO authenticated
  USING (is_store_owner(auth.uid(), store_id) OR is_super_admin(auth.uid()));

-- New policy: anon can read orders for tracking (by order_number + phone)
-- Uses v_order_tracking view ideally, but we need INSERT from anon too
CREATE POLICY "Anon can read own orders for tracking"
  ON orders FOR SELECT TO anon
  USING (false); -- Force anon to use v_order_tracking view instead

-- ============ 2. REVIEWS: Remove public SELECT ============
-- Drop the overly permissive "anyone can read" 
DROP POLICY IF EXISTS "Anyone can read reviews" ON reviews;

-- Drop duplicate SELECT policies
DROP POLICY IF EXISTS "Store owners can view all reviews" ON reviews;
DROP POLICY IF EXISTS "Store owners read their store reviews" ON reviews;

-- Owners can read all their reviews (with full data including phone)
CREATE POLICY "Owners read store reviews"
  ON reviews FOR SELECT TO authenticated
  USING (is_store_owner(auth.uid(), store_id) OR is_super_admin(auth.uid()));

-- Public access to reviews goes through get_public_reviews() function (already exists)
-- which masks names and omits phone numbers

-- ============ 3. CUSTOMERS: Remove anon full access ============
DROP POLICY IF EXISTS "Storefront customer access" ON customers;

-- Anon should NOT be able to read all customers
-- The storefront uses customer_matches_session() for lookup
-- Keep upsert for order flow but restrict SELECT

-- ============ 4. STORE_STAFF: Create safe view ============
-- Create a view that excludes password_hash for admin usage
CREATE OR REPLACE VIEW v_safe_store_staff AS
SELECT 
  id, store_id, name, cpf, role, is_active,
  created_at, updated_at
FROM store_staff;

-- Grant access to the view
GRANT SELECT ON v_safe_store_staff TO authenticated;

-- ============ 5. POINT_TRANSACTIONS: Cleanup duplicate policies ============
-- Remove redundant policies (keep only the most restrictive ones)
DROP POLICY IF EXISTS "Store owners can read their point transactions" ON point_transactions;
DROP POLICY IF EXISTS "Store owners can update their point transactions" ON point_transactions;
DROP POLICY IF EXISTS "Store owners can view their point transactions" ON point_transactions;
DROP POLICY IF EXISTS "Store owners read their store transactions" ON point_transactions;
DROP POLICY IF EXISTS "Owners can manage transactions" ON point_transactions;
DROP POLICY IF EXISTS "Store owners can update point transactions" ON point_transactions;

-- Keep only:
-- "Point transactions only visible to store owner" (SELECT)
-- "Store owners can delete their point transactions" (DELETE)
-- "Storefront can create point transactions" (INSERT)

-- Add proper UPDATE policy
CREATE POLICY "Store owners update point transactions"
  ON point_transactions FOR UPDATE TO authenticated
  USING (is_store_owner(auth.uid(), store_id))
  WITH CHECK (is_store_owner(auth.uid(), store_id));

-- ============ 6. CUSTOMER_POINTS: Cleanup duplicates ============
DROP POLICY IF EXISTS "Store owners manage customer points" ON customer_points;
-- Keep "Customer points strictly isolated by store" (SELECT)
-- Keep "Store owners can delete their customer points" (DELETE)

-- Add INSERT/UPDATE for owners
CREATE POLICY "Store owners insert customer points"
  ON customer_points FOR INSERT TO authenticated
  WITH CHECK (is_store_owner(auth.uid(), store_id));

CREATE POLICY "Store owners update customer points"
  ON customer_points FOR UPDATE TO authenticated
  USING (is_store_owner(auth.uid(), store_id))
  WITH CHECK (is_store_owner(auth.uid(), store_id));

-- Allow anon to upsert customer_points (loyalty from storefront)
CREATE POLICY "Storefront can upsert customer points"
  ON customer_points FOR INSERT TO anon
  WITH CHECK (
    store_id IS NOT NULL 
    AND customer_phone IS NOT NULL 
    AND length(customer_phone) >= 10
    AND EXISTS (SELECT 1 FROM stores WHERE id = store_id AND is_active = true)
  );
