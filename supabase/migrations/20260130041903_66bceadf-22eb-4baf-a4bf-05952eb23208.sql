-- =====================================================
-- MENU ARCHITECTURE V2 - DATABASE MIGRATION
-- =====================================================

-- 1. Add group_purpose to category_option_groups
-- This defines the semantic purpose of each option group
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'category_option_groups' AND column_name = 'group_purpose'
  ) THEN
    ALTER TABLE category_option_groups 
    ADD COLUMN group_purpose text DEFAULT 'addon';
  END IF;
END $$;

COMMENT ON COLUMN category_option_groups.group_purpose IS 
'Semantic purpose: primary_flavor, size_modifier, required_choice, addon, upsell_suggestion';

-- 2. Add display_context to category_option_groups
-- This controls HOW the group is displayed
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'category_option_groups' AND column_name = 'display_context'
  ) THEN
    ALTER TABLE category_option_groups 
    ADD COLUMN display_context text DEFAULT 'modal';
  END IF;
END $$;

COMMENT ON COLUMN category_option_groups.display_context IS 
'Display mode: modal, inline, step, drawer';

-- 3. Add trigger_after_add to upsell_modals
-- Controls when upsell appears
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'upsell_modals' AND column_name = 'trigger_after_add'
  ) THEN
    ALTER TABLE upsell_modals 
    ADD COLUMN trigger_after_add boolean DEFAULT true;
  END IF;
END $$;

-- 4. Add trigger_categories to upsell_modals (which categories trigger this modal)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'upsell_modals' AND column_name = 'trigger_categories'
  ) THEN
    ALTER TABLE upsell_modals 
    ADD COLUMN trigger_categories uuid[] DEFAULT '{}';
  END IF;
END $$;

-- 5. Create flow_configurations table for step-by-step flows
CREATE TABLE IF NOT EXISTS flow_configurations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  step_order integer NOT NULL DEFAULT 0,
  step_type text NOT NULL, -- 'size', 'flavor', 'edge', 'dough', 'addon_group', 'quantity'
  step_label text, -- Custom label for the step
  option_group_id uuid REFERENCES category_option_groups(id) ON DELETE SET NULL,
  is_required boolean DEFAULT false,
  is_enabled boolean DEFAULT true,
  skip_if_single boolean DEFAULT false, -- Auto-select if only one option
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(category_id, step_order)
);

-- Enable RLS on flow_configurations
ALTER TABLE flow_configurations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for flow_configurations
CREATE POLICY "Anyone can read active flow configurations"
ON flow_configurations FOR SELECT
USING (is_enabled = true);

CREATE POLICY "Store owners can manage flow configurations"
ON flow_configurations FOR ALL
USING (is_store_owner(auth.uid(), store_id));

-- 6. Create upsell_rules table for intelligent upsell logic
CREATE TABLE IF NOT EXISTS upsell_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  trigger_type text NOT NULL, -- 'after_category', 'after_product', 'cart_value', 'cart_empty'
  trigger_category_ids uuid[] DEFAULT '{}',
  trigger_product_ids uuid[] DEFAULT '{}',
  trigger_min_cart_value numeric DEFAULT 0,
  suggest_category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  suggest_product_ids uuid[] DEFAULT '{}',
  modal_title text,
  modal_description text,
  priority integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on upsell_rules
ALTER TABLE upsell_rules ENABLE ROW LEVEL SECURITY;

-- RLS Policies for upsell_rules
CREATE POLICY "Anyone can read active upsell rules"
ON upsell_rules FOR SELECT
USING (is_active = true);

CREATE POLICY "Store owners can manage upsell rules"
ON upsell_rules FOR ALL
USING (is_store_owner(auth.uid(), store_id));

-- 7. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_flow_configurations_category ON flow_configurations(category_id);
CREATE INDEX IF NOT EXISTS idx_flow_configurations_store ON flow_configurations(store_id);
CREATE INDEX IF NOT EXISTS idx_upsell_rules_store ON upsell_rules(store_id);
CREATE INDEX IF NOT EXISTS idx_category_option_groups_purpose ON category_option_groups(group_purpose);

-- 8. Update timestamp trigger for new tables
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_flow_configurations_updated_at ON flow_configurations;
CREATE TRIGGER update_flow_configurations_updated_at
  BEFORE UPDATE ON flow_configurations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_upsell_rules_updated_at ON upsell_rules;
CREATE TRIGGER update_upsell_rules_updated_at
  BEFORE UPDATE ON upsell_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();