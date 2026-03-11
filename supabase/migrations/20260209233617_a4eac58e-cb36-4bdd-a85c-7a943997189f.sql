
-- Add is_featured and featured_label to all item/size/type tables
-- Also add missing description to pizza_edges

-- Pizza Sizes
ALTER TABLE public.pizza_sizes ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
ALTER TABLE public.pizza_sizes ADD COLUMN IF NOT EXISTS featured_label text DEFAULT 'Destaque';

-- Pizza Edges
ALTER TABLE public.pizza_edges ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.pizza_edges ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
ALTER TABLE public.pizza_edges ADD COLUMN IF NOT EXISTS featured_label text DEFAULT 'Destaque';

-- Pizza Doughs
ALTER TABLE public.pizza_doughs ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
ALTER TABLE public.pizza_doughs ADD COLUMN IF NOT EXISTS featured_label text DEFAULT 'Destaque';

-- Standard Sizes
ALTER TABLE public.standard_sizes ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
ALTER TABLE public.standard_sizes ADD COLUMN IF NOT EXISTS featured_label text DEFAULT 'Destaque';

-- Beverage Types
ALTER TABLE public.beverage_types ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false;
ALTER TABLE public.beverage_types ADD COLUMN IF NOT EXISTS featured_label text DEFAULT 'Destaque';
