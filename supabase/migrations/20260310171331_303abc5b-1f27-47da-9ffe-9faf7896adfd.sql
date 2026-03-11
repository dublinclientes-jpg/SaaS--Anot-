CREATE POLICY "Public can read active stores via view"
  ON public.stores
  FOR SELECT
  TO anon
  USING (is_active = true);