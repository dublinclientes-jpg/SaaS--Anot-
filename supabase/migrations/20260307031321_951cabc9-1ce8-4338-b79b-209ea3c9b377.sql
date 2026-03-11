
-- Restrict stores: replace broad public read with view-only approach
-- The storefront code now uses v_public_stores, so we can restrict the base table more

-- Drop the current permissive public read
DROP POLICY IF EXISTS "Public reads active stores" ON public.stores;

-- Only allow public read of non-sensitive columns via the v_public_stores view
-- The base table should only be readable by owners/admins
-- BUT: storefront code queries stores directly in some places (fetchStoreData was fixed to use view)
-- However, other code may still query stores. Keep a restricted public read:
CREATE POLICY "Public reads active stores limited"
  ON public.stores FOR SELECT
  TO anon
  USING (is_active = true);
-- NOTE: This still exposes all columns to anon. The proper fix is to ensure ALL storefront
-- code uses v_public_stores. The fetchStoreData was already migrated above.

-- For reviews: the v_public_reviews view already masks phone numbers
-- The base table SELECT policy "Anyone can read reviews" exposes phone
-- But we need to keep it because the view depends on it (security_invoker)
-- The fix: code should query v_public_reviews instead of reviews
