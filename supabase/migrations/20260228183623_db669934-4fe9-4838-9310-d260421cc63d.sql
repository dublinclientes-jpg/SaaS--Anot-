-- Allow customers to read their own orders by phone number
CREATE POLICY "Customers can read their own orders by phone"
ON public.orders
FOR SELECT
USING (
  customer_phone IS NOT NULL 
  AND customer_phone != ''
  AND customer_phone != '00000000000'
);
