-- Fix security warnings from previous migration

-- 1. Fix function search path for update_updated_at_column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Add explicit INSERT policy for flow_configurations (fix RLS no policy warning)
DROP POLICY IF EXISTS "Store owners can insert flow configurations" ON flow_configurations;
CREATE POLICY "Store owners can insert flow configurations"
ON flow_configurations FOR INSERT
WITH CHECK (is_store_owner(auth.uid(), store_id));

DROP POLICY IF EXISTS "Store owners can update flow configurations" ON flow_configurations;
CREATE POLICY "Store owners can update flow configurations"
ON flow_configurations FOR UPDATE
USING (is_store_owner(auth.uid(), store_id))
WITH CHECK (is_store_owner(auth.uid(), store_id));

DROP POLICY IF EXISTS "Store owners can delete flow configurations" ON flow_configurations;
CREATE POLICY "Store owners can delete flow configurations"
ON flow_configurations FOR DELETE
USING (is_store_owner(auth.uid(), store_id));

-- 3. Add explicit INSERT policy for upsell_rules
DROP POLICY IF EXISTS "Store owners can insert upsell rules" ON upsell_rules;
CREATE POLICY "Store owners can insert upsell rules"
ON upsell_rules FOR INSERT
WITH CHECK (is_store_owner(auth.uid(), store_id));

DROP POLICY IF EXISTS "Store owners can update upsell rules" ON upsell_rules;
CREATE POLICY "Store owners can update upsell rules"
ON upsell_rules FOR UPDATE
USING (is_store_owner(auth.uid(), store_id))
WITH CHECK (is_store_owner(auth.uid(), store_id));

DROP POLICY IF EXISTS "Store owners can delete upsell rules" ON upsell_rules;
CREATE POLICY "Store owners can delete upsell rules"
ON upsell_rules FOR DELETE
USING (is_store_owner(auth.uid(), store_id));