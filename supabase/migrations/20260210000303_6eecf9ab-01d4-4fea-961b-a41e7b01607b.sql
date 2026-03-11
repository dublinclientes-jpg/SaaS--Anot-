
-- Table for per-item option group overrides
-- Allows hiding specific option groups for specific items (sizes, flavors, types)
CREATE TABLE public.item_option_overrides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  item_id UUID NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('pizza_size', 'pizza_flavor', 'standard_size', 'beverage_type', 'product')),
  option_group_id UUID NOT NULL REFERENCES public.category_option_groups(id) ON DELETE CASCADE,
  is_hidden BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(store_id, item_id, option_group_id)
);

-- Indexes for common lookups
CREATE INDEX idx_item_option_overrides_item ON public.item_option_overrides(item_id, item_type);
CREATE INDEX idx_item_option_overrides_category ON public.item_option_overrides(category_id);
CREATE INDEX idx_item_option_overrides_store ON public.item_option_overrides(store_id);

-- Enable RLS
ALTER TABLE public.item_option_overrides ENABLE ROW LEVEL SECURITY;

-- Store owners can manage their overrides
CREATE POLICY "Store owners can view overrides"
  ON public.item_option_overrides FOR SELECT
  USING (
    store_id IN (SELECT store_id FROM public.profiles WHERE id = auth.uid())
    OR is_super_admin(auth.uid())
  );

CREATE POLICY "Store owners can insert overrides"
  ON public.item_option_overrides FOR INSERT
  WITH CHECK (
    store_id IN (SELECT store_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Store owners can update overrides"
  ON public.item_option_overrides FOR UPDATE
  USING (
    store_id IN (SELECT store_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Store owners can delete overrides"
  ON public.item_option_overrides FOR DELETE
  USING (
    store_id IN (SELECT store_id FROM public.profiles WHERE id = auth.uid())
  );

-- Public read for storefront (so customers see the right options)
CREATE POLICY "Public can view overrides for active stores"
  ON public.item_option_overrides FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.stores WHERE id = store_id AND is_active = true)
  );
