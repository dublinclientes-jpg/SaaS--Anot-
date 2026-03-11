
CREATE TABLE public.raffle_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  winners JSONB NOT NULL DEFAULT '[]'::jsonb,
  participants_count INTEGER NOT NULL DEFAULT 0,
  winners_count INTEGER NOT NULL DEFAULT 1,
  period_filter TEXT DEFAULT 'all',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.raffle_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can manage raffle history"
ON public.raffle_history
FOR ALL
USING (is_store_owner(auth.uid(), store_id))
WITH CHECK (is_store_owner(auth.uid(), store_id));
