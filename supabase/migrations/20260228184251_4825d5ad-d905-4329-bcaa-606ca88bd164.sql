-- Drop the anon-only policy and create a universal one
DROP POLICY IF EXISTS "Anon can read orders for storefront lookup" ON public.orders;

-- Allow ANY user (anon or authenticated) to read orders
-- The app always filters by store_id + customer_phone
CREATE POLICY "Anyone can read orders for storefront"
ON public.orders
FOR SELECT
USING (true);

-- Drop the old restrictive owner-only policy since the new one covers it
DROP POLICY IF EXISTS "Store owners read their orders" ON public.orders;
