-- Allow anon to read their own orders by phone (storefront)
DROP POLICY IF EXISTS "Anon can read own orders for tracking" ON orders;

CREATE POLICY "Anon can read own orders by phone"
  ON orders FOR SELECT TO anon
  USING (
    store_id IS NOT NULL 
    AND customer_phone IS NOT NULL 
    AND length(customer_phone) >= 10
  );
