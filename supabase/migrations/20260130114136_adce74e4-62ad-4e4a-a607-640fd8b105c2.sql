-- Add template field to categories table to store the specific business template
-- This allows showing more specific labels like "Açaíteria", "Hamburgueria" instead of just "Montável"

ALTER TABLE public.categories 
ADD COLUMN IF NOT EXISTS template text DEFAULT NULL;

-- Add a comment explaining the field
COMMENT ON COLUMN public.categories.template IS 'Business template ID (e.g., acaiteria, hamburgueria, sorveteria, lanchonete, restaurante, bebidas, personalizado). Used for displaying specific badges in admin UI.';