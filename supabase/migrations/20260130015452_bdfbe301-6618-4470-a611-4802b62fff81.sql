-- Ativar conta a@gmail.com com 7 dias de trial (created_at = hoje)
UPDATE public.profiles 
SET created_at = now()
WHERE id = '69d4b96a-f8dc-48cd-a705-c96694779a33';