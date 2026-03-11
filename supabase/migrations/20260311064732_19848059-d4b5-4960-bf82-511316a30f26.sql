
-- Add mobile_image_url to banners table
ALTER TABLE public.banners ADD COLUMN IF NOT EXISTS mobile_image_url text;

-- Add carousel settings to stores table
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS carousel_enabled boolean DEFAULT false;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS carousel_interval integer DEFAULT 4;

-- Recreate v_public_stores to include new columns
DROP VIEW IF EXISTS public.v_public_stores;

CREATE VIEW public.v_public_stores AS
SELECT
  id, name, slug, logo_url, banner_url, banner_mobile_url,
  primary_color, secondary_color, sidebar_color, font_family,
  address, phone, whatsapp, instagram,
  open_hour, close_hour, is_open_override,
  about_us, estimated_prep_time, estimated_delivery_time,
  google_maps_link, schedule, min_order_value,
  delivery_fee, is_active, created_at,
  carousel_enabled, carousel_interval
FROM public.stores;

ALTER VIEW public.v_public_stores SET (security_invoker = on);

-- Recreate v_public_banners to include mobile_image_url
DROP VIEW IF EXISTS public.v_public_banners;

CREATE VIEW public.v_public_banners AS
SELECT
  id, store_id, title, image_url, mobile_image_url, link_url,
  target_category_id, display_order, is_active,
  scheduled_start, scheduled_end
FROM public.banners;

ALTER VIEW public.v_public_banners SET (security_invoker = on);
