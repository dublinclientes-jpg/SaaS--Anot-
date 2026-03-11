-- Renovar trial da conta a@gmail.com por mais 7 dias
UPDATE public.subscriptions 
SET trial_ends_at = now() + interval '7 days',
    updated_at = now()
WHERE store_id = 'd76c472f-b50d-4025-842f-1513a377d4f0';