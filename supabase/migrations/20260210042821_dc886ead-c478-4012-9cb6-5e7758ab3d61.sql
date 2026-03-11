
-- Phase 3: Banners → Categorias (internal navigation)
ALTER TABLE public.banners
ADD COLUMN IF NOT EXISTS target_category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.banners.target_category_id IS 'When set, clicking the banner scrolls to this category in the storefront';

-- Update the public banners view to include target_category_id
DROP VIEW IF EXISTS public.v_public_banners;
CREATE VIEW public.v_public_banners WITH (security_invoker = on) AS
SELECT 
  id,
  store_id,
  title,
  image_url,
  link_url,
  target_category_id,
  display_order,
  is_active,
  scheduled_start,
  scheduled_end
FROM public.banners
WHERE is_active = true
  AND (scheduled_start IS NULL OR scheduled_start <= now())
  AND (scheduled_end IS NULL OR scheduled_end >= now());

-- Index for target category lookups
CREATE INDEX IF NOT EXISTS idx_banners_target_category ON public.banners(target_category_id) WHERE target_category_id IS NOT NULL;
