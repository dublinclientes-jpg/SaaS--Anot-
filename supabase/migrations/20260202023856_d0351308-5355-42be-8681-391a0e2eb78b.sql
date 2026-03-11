-- =====================================================
-- ADDITIONAL SECURITY FIXES
-- Fix remaining security vulnerabilities
-- =====================================================

-- 1. COUPON_USAGES: Remove public read access, restrict to store owner
DROP POLICY IF EXISTS "Anyone can read coupon usage" ON coupon_usages;

CREATE POLICY "Coupon usage only visible to store owner"
ON coupon_usages FOR SELECT
USING (
  is_store_owner(auth.uid(), store_id)
  OR is_super_admin(auth.uid())
);

-- 2. INVENTORY_MOVEMENTS: Restrict public read
DROP POLICY IF EXISTS "Anyone can read inventory movements" ON inventory_movements;

CREATE POLICY "Inventory movements only visible to store owner"
ON inventory_movements FOR SELECT
USING (
  is_store_owner(auth.uid(), store_id)
  OR is_super_admin(auth.uid())
);

-- 3. Ensure customers table has no public access
-- Drop any permissive SELECT policies
DROP POLICY IF EXISTS "Deny anon access to customers" ON customers;
DROP POLICY IF EXISTS "Anyone can read customers" ON customers;

-- Add explicit deny for anon
CREATE POLICY "Block anon from customers"
ON customers FOR SELECT TO anon
USING (false);

-- 4. Ensure subscriptions are fully protected  
DROP POLICY IF EXISTS "Anyone can view subscriptions" ON subscriptions;
DROP POLICY IF EXISTS "Public can view subscriptions" ON subscriptions;

-- The "Subscriptions only visible to store owner" policy was created in previous migration
-- Just ensure no public access exists

-- 5. Add index for coupon lookups
CREATE INDEX IF NOT EXISTS idx_coupons_store_code 
ON coupons(store_id, code) 
WHERE is_active = true;

-- 6. Add index for subscription status checks
CREATE INDEX IF NOT EXISTS idx_subscriptions_store_status 
ON subscriptions(store_id, status);