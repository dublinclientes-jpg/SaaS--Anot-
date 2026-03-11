
-- Store Promotions table
CREATE TABLE public.store_promotions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  original_price NUMERIC,
  promotional_price NUMERIC,
  badge_text TEXT,
  linked_product_id UUID,
  linked_category_id UUID,
  is_active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for storefront queries
CREATE INDEX idx_store_promotions_store_active ON public.store_promotions(store_id) WHERE is_active = true;

-- RLS
ALTER TABLE public.store_promotions ENABLE ROW LEVEL SECURITY;

-- Public read for storefront
CREATE POLICY "Public can view active promotions"
  ON public.store_promotions FOR SELECT
  USING (is_active = true);

-- Owner full access
CREATE POLICY "Store owner can manage promotions"
  ON public.store_promotions FOR ALL
  TO authenticated
  USING (public.is_store_owner(auth.uid(), store_id))
  WITH CHECK (public.is_store_owner(auth.uid(), store_id));

-- Updated_at trigger
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.store_promotions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
