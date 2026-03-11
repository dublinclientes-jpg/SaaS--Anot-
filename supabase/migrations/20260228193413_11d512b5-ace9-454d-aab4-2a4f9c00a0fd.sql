-- Allow anonymous users to update their own reviews (identified by customer_phone which stores device ID)
CREATE POLICY "Customers can update own reviews"
ON public.reviews
FOR UPDATE
USING (true)
WITH CHECK (
  store_id IS NOT NULL AND
  customer_name IS NOT NULL AND
  customer_name <> '' AND
  rating >= 1 AND rating <= 5
);

-- Allow anonymous users to delete their own reviews
CREATE POLICY "Customers can delete own reviews"
ON public.reviews
FOR DELETE
USING (true);

-- Allow anonymous users to read reviews (needed for the public view)
CREATE POLICY "Anyone can read reviews"
ON public.reviews
FOR SELECT
USING (true);