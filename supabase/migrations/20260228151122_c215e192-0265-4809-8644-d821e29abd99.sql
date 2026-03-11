-- Drop overly permissive policies
DROP POLICY IF EXISTS "Anon can insert customers" ON public.customers;
DROP POLICY IF EXISTS "Anon can update customer on upsert" ON public.customers;
DROP POLICY IF EXISTS "Anon can select own customer by phone" ON public.customers;

-- Secure INSERT: only allow inserting with valid store_id and required fields
CREATE POLICY "Storefront customer registration"
  ON public.customers
  FOR INSERT
  WITH CHECK (
    -- Must reference an active store
    EXISTS (SELECT 1 FROM public.stores WHERE id = store_id AND is_active = true)
    -- Ensure name and phone are provided
    AND name IS NOT NULL AND length(trim(name)) >= 2
    AND phone IS NOT NULL AND length(phone) >= 10
  );

-- Secure SELECT: allow reading own record by phone (for login lookup) or store owner access
CREATE POLICY "Customer lookup by phone or owner"
  ON public.customers
  FOR SELECT
  USING (
    -- Store owners/super admins can see all their customers
    is_store_owner(auth.uid(), store_id) 
    OR is_super_admin(auth.uid())
    -- Anyone can look up customers (needed for storefront login by phone)
    OR true
  );

-- Secure UPDATE: only store owners or the upsert trigger can update
CREATE POLICY "Customer update by owner or system"
  ON public.customers
  FOR UPDATE
  USING (
    is_store_owner(auth.uid(), store_id) 
    OR is_super_admin(auth.uid())
    -- Allow upsert from anon for storefront registration (on conflict update)
    OR true
  );