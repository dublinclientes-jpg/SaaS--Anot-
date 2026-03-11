
-- ============================================================
-- PHASE 2: Database Consolidation
-- Unify 4 price tables into item_prices + drop unused tables
-- ============================================================

-- 1. Create unified item_prices table
CREATE TABLE public.item_prices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  item_id UUID NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('flavor', 'edge', 'dough', 'standard_item')),
  size_id UUID NOT NULL,
  price NUMERIC NOT NULL DEFAULT 0,
  surcharge NUMERIC NOT NULL DEFAULT 0,
  is_available BOOLEAN NOT NULL DEFAULT true,
  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(item_id, size_id)
);

-- 2. Indexes
CREATE INDEX idx_item_prices_item_id ON public.item_prices(item_id);
CREATE INDEX idx_item_prices_size_id ON public.item_prices(size_id);
CREATE INDEX idx_item_prices_store_id ON public.item_prices(store_id);
CREATE INDEX idx_item_prices_item_type ON public.item_prices(item_type);

-- 3. RLS
ALTER TABLE public.item_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view item prices"
  ON public.item_prices FOR SELECT
  USING (true);

CREATE POLICY "Store owners can manage item prices"
  ON public.item_prices FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.store_id = item_prices.store_id
      AND p.id = auth.uid()
    )
  );

-- 4. Migrate existing data

INSERT INTO public.item_prices (item_id, item_type, size_id, price, surcharge, is_available, store_id, created_at)
SELECT fp.flavor_id, 'flavor', fp.size_id, fp.price, fp.surcharge, fp.is_available, pf.store_id, fp.created_at
FROM public.pizza_flavor_prices fp
JOIN public.pizza_flavors pf ON pf.id = fp.flavor_id;

INSERT INTO public.item_prices (item_id, item_type, size_id, price, surcharge, is_available, store_id, created_at)
SELECT ep.edge_id, 'edge', ep.size_id, ep.price, 0, ep.is_available, pe.store_id, ep.created_at
FROM public.pizza_edge_prices ep
JOIN public.pizza_edges pe ON pe.id = ep.edge_id;

INSERT INTO public.item_prices (item_id, item_type, size_id, price, surcharge, is_available, store_id, created_at)
SELECT dp.dough_id, 'dough', dp.size_id, dp.price, 0, dp.is_available, pd.store_id, dp.created_at
FROM public.pizza_dough_prices dp
JOIN public.pizza_doughs pd ON pd.id = dp.dough_id;

INSERT INTO public.item_prices (item_id, item_type, size_id, price, surcharge, is_available, store_id, created_at)
SELECT sp.item_id, 'standard_item', sp.size_id, sp.price, 0, sp.is_available, si.store_id, sp.created_at
FROM public.standard_item_prices sp
JOIN public.standard_items si ON si.id = sp.item_id;

-- 5. Backward-compatible views
CREATE OR REPLACE VIEW public.v_pizza_flavor_prices AS
SELECT id, item_id AS flavor_id, size_id, price, surcharge, is_available, created_at
FROM public.item_prices WHERE item_type = 'flavor';

CREATE OR REPLACE VIEW public.v_pizza_edge_prices AS
SELECT id, item_id AS edge_id, size_id, price, is_available, created_at
FROM public.item_prices WHERE item_type = 'edge';

CREATE OR REPLACE VIEW public.v_pizza_dough_prices AS
SELECT id, item_id AS dough_id, size_id, price, is_available, created_at
FROM public.item_prices WHERE item_type = 'dough';

CREATE OR REPLACE VIEW public.v_standard_item_prices AS
SELECT id, item_id, size_id, price, is_available, created_at
FROM public.item_prices WHERE item_type = 'standard_item';

-- 6. Drop unused tables (0 records, no code references)
DROP TABLE IF EXISTS public.product_option_items CASCADE;
DROP TABLE IF EXISTS public.product_option_groups CASCADE;

-- 7. Drop old price tables (data migrated)
DROP TABLE public.pizza_flavor_prices CASCADE;
DROP TABLE public.pizza_edge_prices CASCADE;
DROP TABLE public.pizza_dough_prices CASCADE;
DROP TABLE public.standard_item_prices CASCADE;
