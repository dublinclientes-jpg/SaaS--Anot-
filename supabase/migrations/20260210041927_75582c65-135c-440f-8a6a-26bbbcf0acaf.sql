
-- Fix SECURITY DEFINER views → use SECURITY INVOKER
ALTER VIEW public.v_pizza_flavor_prices SET (security_invoker = on);
ALTER VIEW public.v_pizza_edge_prices SET (security_invoker = on);
ALTER VIEW public.v_pizza_dough_prices SET (security_invoker = on);
ALTER VIEW public.v_standard_item_prices SET (security_invoker = on);
