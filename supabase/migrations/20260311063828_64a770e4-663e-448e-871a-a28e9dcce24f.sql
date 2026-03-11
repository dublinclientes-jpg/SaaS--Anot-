
DROP VIEW IF EXISTS public.v_public_stores;

CREATE VIEW public.v_public_stores AS
SELECT
  id, name, slug, logo_url, banner_url, banner_mobile_url,
  primary_color, secondary_color, sidebar_color, font_family,
  address, phone, whatsapp, instagram,
  open_hour, close_hour, is_open_override,
  about_us, estimated_prep_time, estimated_delivery_time,
  google_maps_link, schedule, min_order_value,
  delivery_fee, is_active, created_at
FROM public.stores;
