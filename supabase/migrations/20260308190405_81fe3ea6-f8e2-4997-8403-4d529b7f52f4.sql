CREATE OR REPLACE VIEW v_public_stores AS
SELECT 
  id,
  name,
  slug,
  logo_url,
  banner_url,
  primary_color,
  secondary_color,
  is_active,
  address,
  phone,
  whatsapp,
  instagram,
  about_us,
  google_maps_link,
  delivery_fee,
  min_order_value,
  estimated_delivery_time,
  estimated_prep_time,
  schedule,
  font_family,
  open_hour,
  close_hour,
  is_open_override,
  created_at,
  sidebar_color
FROM stores
WHERE is_active = true;