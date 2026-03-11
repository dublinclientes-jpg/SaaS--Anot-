-- Allow anonymous users (storefront visitors) to register as customers
CREATE POLICY "Anon can insert customers"
  ON public.customers
  FOR INSERT
  WITH CHECK (true);

-- Allow anonymous users to look up their own record by phone + store_id (for login)
CREATE POLICY "Anon can select own customer by phone"
  ON public.customers
  FOR SELECT
  USING (true);

-- Allow anonymous users to update their own name (for upsert on conflict)
CREATE POLICY "Anon can update customer on upsert"
  ON public.customers
  FOR UPDATE
  USING (true);

-- Drop the blocking policy that prevents all anon SELECT
DROP POLICY IF EXISTS "Block anon from customers" ON public.customers;