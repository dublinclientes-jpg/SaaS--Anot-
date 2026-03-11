-- Adicionar a@gmail.com como super_admin
INSERT INTO public.user_roles (user_id, role)
VALUES ('69d4b96a-f8dc-48cd-a705-c96694779a33', 'super_admin')
ON CONFLICT (user_id, role) DO NOTHING;