-- =============================================
-- FASE 1: Melhorias no esquema do cardápio
-- =============================================

-- 1. Adicionar comentário para documentar os valores de display_mode
COMMENT ON COLUMN categories.display_mode IS 'Modo de exibição: list (lista única), grid (grade 2x2), cards (cards visuais)';

-- 2. Garantir que upsell_modals tenha todas as colunas necessárias
-- A coluna display_order já existe, apenas garantir índice para performance
CREATE INDEX IF NOT EXISTS idx_upsell_modals_display_order ON upsell_modals(store_id, display_order);
CREATE INDEX IF NOT EXISTS idx_upsell_modals_trigger_category ON upsell_modals(trigger_category_id);

-- 3. Criar índices para performance nas consultas mais comuns
CREATE INDEX IF NOT EXISTS idx_categories_store_display ON categories(store_id, display_order) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_category_display ON products(category_id, display_order) WHERE is_available = true;

-- 4. Adicionar coluna de link de categoria aos cupons (para cupons por categoria)
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS applies_to_category_id uuid REFERENCES categories(id) ON DELETE SET NULL;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS applies_to_product_id uuid REFERENCES products(id) ON DELETE SET NULL;

-- 5. Adicionar agendamento aos banners
ALTER TABLE banners ADD COLUMN IF NOT EXISTS scheduled_start timestamp with time zone;
ALTER TABLE banners ADD COLUMN IF NOT EXISTS scheduled_end timestamp with time zone;

-- 6. Criar índice para banners agendados
CREATE INDEX IF NOT EXISTS idx_banners_schedule ON banners(store_id, scheduled_start, scheduled_end) WHERE is_active = true;