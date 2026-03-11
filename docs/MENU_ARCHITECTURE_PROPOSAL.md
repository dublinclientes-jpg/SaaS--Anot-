# 📋 PROPOSTA DE REESTRUTURAÇÃO DO SISTEMA DE CARDÁPIO DIGITAL

**Data**: 30/01/2026  
**Versão**: 1.0  
**Status**: Aguardando aprovação

---

## 📊 ÍNDICE

1. [Análise do Sistema Atual](#1-análise-do-sistema-atual)
2. [Problemas Identificados](#2-problemas-identificados)
3. [Proposta de Nova Arquitetura](#3-proposta-de-nova-arquitetura)
4. [Mudanças no Banco de Dados](#4-mudanças-no-banco-de-dados)
5. [Fluxos de Usuário](#5-fluxos-de-usuário)
6. [Plano de Implementação](#6-plano-de-implementação)
7. [Próximos Passos](#7-próximos-passos)

---

## 1. ANÁLISE DO SISTEMA ATUAL

### 1.1 Modelos de Negócio Suportados

| Tipo | `category_type` | Exemplo | Componente Principal |
|------|-----------------|---------|---------------------|
| **Padrão** | `null` ou `padrao` | Hambúrgueria, petiscaria | `ProductGrid` → `ProductDetailDrawer` |
| **Pizza** | `pizza` | Pizzarias | `PizzaSizeGrid` → `PizzaFlavorDrawer` |
| **Standard** | `standard` | Açaí, Poke, Montáveis | `StandardCategoryGrid` |
| **Bebidas** | `beverages` | Bebidas | `BeverageTypesGrid` |

### 1.2 Estrutura de Dados Atual

```
┌─────────────────────────────────────────────────────────────────┐
│                        TABELAS PRINCIPAIS                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  categories                                                      │
│  ├── id, name, slug, category_type                              │
│  ├── use_sequential_flow (para pizzas)                          │
│  ├── has_base_product                                           │
│  └── allow_quantity_selector                                    │
│                                                                  │
│  products (Modelo Padrão)                                       │
│  ├── id, name, price, category_id                               │
│  └── is_available, is_featured                                  │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ SISTEMA DE PIZZA                                            ││
│  │ pizza_sizes → pizza_flavors → pizza_edges → pizza_doughs   ││
│  │     ↓              ↓               ↓              ↓         ││
│  │ pizza_flavor_prices, pizza_edge_prices, pizza_dough_prices  ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ SISTEMA STANDARD                                            ││
│  │ standard_sizes → standard_items → category_option_groups    ││
│  │                                         ↓                    ││
│  │                               category_option_items          ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ SISTEMA DE PERSONALIZAÇÃO (Todos os modelos)                ││
│  │ category_option_groups                                       ││
│  │ ├── is_primary (sabor/base vs adicional)                    ││
│  │ ├── selection_type: single | multiple                       ││
│  │ ├── is_required: boolean                                    ││
│  │ ├── min_selections / max_selections                         ││
│  │ └── category_option_items (itens do grupo)                  ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │ SISTEMA DE UPSELL                                           ││
│  │ upsell_modals                                                ││
│  │ ├── trigger_category_id (quando mostrar)                    ││
│  │ ├── modal_type, content_type                                ││
│  │ ├── display_order (ordem dos modais)                        ││
│  │ └── is_active, show_quick_add                               ││
│  └─────────────────────────────────────────────────────────────┘│
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 1.3 Fluxo Atual no Cardápio

```
StorefrontPage.tsx
├── useStorefrontData()      → Carrega loja, categorias, produtos
├── useStorefrontProducts()  → Gerencia modais de produto
├── useStorefrontPizzaFlow() → Gerencia fluxo de pizza
│
├── Renderização condicional:
│   ├── isPizzaCategory    → PizzaSizeGrid
│   ├── isStandardCategory → StandardCategoryGrid
│   ├── isBeveragesCategory → BeverageTypesGrid
│   └── default            → ProductGrid
│
└── Modais:
    ├── ProductCustomizationModal  → Adicionais de categoria
    ├── ProductDetailDrawer        → Produtos simples
    ├── PizzaFlavorSelectionDrawer → Seleção de sabores
    ├── DynamicUpsellModal         → Orquestra modais de upsell
    │   ├── EdgeUpsellModal
    │   ├── DoughUpsellModal
    │   ├── AdditionalsUpsellModal
    │   └── ComboUpsellModal
    └── PizzaDoughSelectionDrawer  → Massas (fluxo separado)
```

---

## 2. PROBLEMAS IDENTIFICADOS

### 🔴 P1: Adicionais Ativos Não Aparecem no Cardápio

**Sintoma**: Grupos de adicionais configurados no admin não aparecem para o cliente.

**Causa Raiz**:
```typescript
// ProductCustomizationModal.tsx linha ~130
const { data: groupsData } = await supabase
  .from("category_option_groups")
  .select("...")
  .eq("category_id", category.id)  // ⚠️ Busca por CATEGORIA
  .eq("is_active", true);
```

O modal busca grupos pela **categoria**, mas não verifica:
1. Se existem **itens ativos** dentro do grupo
2. Se o produto específico deve mostrar esses grupos
3. Se o contexto é correto (produto simples vs pizza vs montável)

**Impacto**: Cliente não vê opções de personalização mesmo quando configuradas.

---

### 🔴 P2: Modais Abrindo Errado ou Não Abrindo

**Sintoma**: 
- Modal que não deveria abrir está abrindo
- Modal configurado não aparece
- Modal aparece em momento errado

**Causa Raiz**:

```typescript
// DynamicUpsellModal.tsx linha ~60
const { data } = await supabase
  .from("upsell_modals")
  .eq("trigger_category_id", triggerCategoryId)  // Depende de passar o ID correto
  .eq("is_active", true);
```

Problemas identificados:
1. `triggerCategoryId` às vezes é `null` ou incorreto
2. Modais configurados como `is_active: false` ainda são buscados
3. Não há fallback quando não encontra configuração

**Fluxo quebrado**:
```
ProductDetailDrawer
└── onClose → showUpsell = true
    └── DynamicUpsellModal(category_id)
        └── ❌ Se category_id não bate com trigger_category_id → fecha imediatamente
```

---

### 🔴 P3: Confusão Entre Tipos de Seleção

**Sintoma**: 
- Adicional de escolha única permite múltipla
- Adicional obrigatório pode ser pulado
- Limite de seleções não é respeitado

**Causa Raiz**: Mesma estrutura usada para propósitos diferentes:

```sql
-- category_option_groups é usado para:
-- 1. Sabores de pizza (is_primary = true, selection_type = multiple)
-- 2. Tipo de pão do hambúrguer (is_required = true, selection_type = single)
-- 3. Adicionais opcionais (is_required = false, selection_type = multiple)
-- 4. Coberturas de açaí (selection_type = multiple, max = 3)
```

Não há clareza sobre:
- Quando mostrar inline vs modal
- Quando é etapa obrigatória vs sugestão
- Se permite quantidade por item

---

### 🔴 P4: Upsell Não Respeita Configuração do Admin

**Sintoma**: 
- Admin configura modal de borda, mas não aparece
- Modal de bebidas aparece mesmo desativado

**Causa Raiz**:

```typescript
// useStorefrontPizzaFlow.tsx linha ~120
if (stepType === 'cart' || stepType === null) {
  // Adiciona ao carrinho E mostra upsell
  setShowUpsellModal(true);  // ⚠️ Sempre mostra
}
```

O fluxo de pizza **sempre** tenta mostrar upsell, independente de:
1. Se existe `upsell_modal` configurado
2. Se o `content_type` é compatível
3. Se foi desativado pelo admin

---

### 🔴 P5: Inconsistência Admin ↔ Cardápio

**Sintoma**: Configurações no admin não refletem no cardápio.

**Causa Raiz**:

| Config no Admin | Onde é lida | Problema |
|-----------------|-------------|----------|
| `is_primary` em grupo | `ProductCustomizationModal` | Grupos primários não são filtrados |
| `display_mode` em grupo | Não é usado | Sempre mostra como modal |
| `show_item_images` | `ProductCustomizationModal` | Parcialmente implementado |
| `is_required` | Validação de submit | Não bloqueia visualmente |

---

### 🟡 P6: Performance de Carregamento

**Sintoma**: Múltiplas queries para montar um produto complexo.

**Queries atuais para pizza**:
1. `pizza_sizes` + `pizza_flavor_prices`
2. `pizza_flavors` + prices por tamanho
3. `pizza_edges` + prices
4. `pizza_doughs` + prices
5. `category_option_groups` + items
6. `upsell_modals`

**Impacto**: Latência perceptível ao navegar entre etapas.

---

## 3. PROPOSTA DE NOVA ARQUITETURA

### 3.1 Princípios de Design

1. **Clareza de Propósito**: Cada tabela/componente tem uma função específica
2. **Configuração Centralizada**: Admin controla tudo, cardápio apenas exibe
3. **Fluxo Previsível**: Mesma entrada → mesma saída
4. **Performance First**: Prefetch agressivo, caching inteligente

### 3.2 Novo Modelo de Dados

#### Nova Tabela: `option_group_types`
```sql
-- Enum para tipos de grupo (referência semântica)
CREATE TYPE option_group_purpose AS ENUM (
  'primary_flavor',    -- Sabor principal (pizza, açaí base)
  'size_modifier',     -- Modifica preço por tamanho
  'required_choice',   -- Escolha obrigatória (tipo de pão)
  'optional_addon',    -- Adicional opcional
  'upsell_suggestion'  -- Sugestão de venda
);
```

#### Alterações em `category_option_groups`
```sql
ALTER TABLE category_option_groups 
ADD COLUMN IF NOT EXISTS group_purpose option_group_purpose DEFAULT 'optional_addon',
ADD COLUMN IF NOT EXISTS display_context TEXT DEFAULT 'modal',  -- modal | inline | step
ADD COLUMN IF NOT EXISTS applies_to_products UUID[] DEFAULT NULL,  -- NULL = todos
ADD COLUMN IF NOT EXISTS show_in_flow_step INTEGER DEFAULT NULL;  -- Ordem no fluxo
```

#### Nova Tabela: `flow_configurations`
```sql
CREATE TABLE IF NOT EXISTS flow_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id),
  category_id UUID NOT NULL REFERENCES categories(id),
  step_order INTEGER NOT NULL,
  step_type TEXT NOT NULL,  -- 'size' | 'flavor' | 'edge' | 'dough' | 'additionals' | 'upsell'
  is_enabled BOOLEAN DEFAULT true,
  is_required BOOLEAN DEFAULT false,
  skip_if_empty BOOLEAN DEFAULT true,  -- Pula se não tem opções
  group_id UUID REFERENCES category_option_groups(id),  -- Qual grupo mostrar
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(store_id, category_id, step_order)
);
```

### 3.3 Nova Estrutura de Componentes

```
src/
├── components/
│   └── storefront/
│       ├── flows/                      # NOVO: Fluxos unificados
│       │   ├── ProductFlow.tsx         # Orquestra qualquer fluxo
│       │   ├── useProductFlow.ts       # Hook de controle
│       │   ├── steps/
│       │   │   ├── SizeStep.tsx
│       │   │   ├── FlavorStep.tsx
│       │   │   ├── AdditionalsStep.tsx
│       │   │   └── ConfirmStep.tsx
│       │   └── types.ts
│       │
│       ├── options/                    # NOVO: Componentes de opção
│       │   ├── OptionGroup.tsx         # Renderiza qualquer grupo
│       │   ├── SingleSelect.tsx        # Escolha única
│       │   ├── MultiSelect.tsx         # Múltipla escolha
│       │   └── QuantitySelect.tsx      # Com quantidade
│       │
│       └── modals/                     # REFATORADO
│           ├── ProductModal.tsx        # Unificado
│           └── UpsellModal.tsx         # Simplificado
│
├── hooks/
│   └── storefront/
│       ├── useProductConfiguration.ts  # NOVO: Carrega config do produto
│       ├── useFlowSteps.ts            # NOVO: Gerencia passos
│       └── useUpsellTrigger.ts        # NOVO: Decide upsell
```

### 3.4 Fluxo Unificado

```typescript
// useProductFlow.ts - Pseudocódigo
interface FlowStep {
  id: string;
  type: 'size' | 'flavor' | 'edge' | 'dough' | 'additionals' | 'upsell';
  isRequired: boolean;
  groupId?: string;
  isComplete: boolean;
  selections: Selection[];
}

function useProductFlow(categoryId: string, productId?: string) {
  // 1. Carrega configuração do fluxo
  const { steps } = useFlowConfiguration(categoryId);
  
  // 2. Filtra etapas que têm dados
  const activeSteps = steps.filter(step => {
    if (step.skipIfEmpty) {
      return hasOptionsForStep(step);
    }
    return step.isEnabled;
  });
  
  // 3. Controle de navegação
  const [currentStep, setCurrentStep] = useState(0);
  
  const canProceed = () => {
    const step = activeSteps[currentStep];
    if (step.isRequired) {
      return step.selections.length >= step.minSelections;
    }
    return true;
  };
  
  const next = () => {
    if (currentStep < activeSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      addToCartAndShowUpsell();
    }
  };
  
  return { activeSteps, currentStep, next, canProceed };
}
```

---

## 4. MUDANÇAS NO BANCO DE DADOS

### 4.1 Migrações Necessárias

#### Migração 1: Enum e Novas Colunas
```sql
-- Criar tipo enum para propósito do grupo
DO $$ BEGIN
  CREATE TYPE option_group_purpose AS ENUM (
    'primary_flavor',
    'size_modifier', 
    'required_choice',
    'optional_addon',
    'upsell_suggestion'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Adicionar colunas em category_option_groups
ALTER TABLE category_option_groups 
ADD COLUMN IF NOT EXISTS group_purpose TEXT DEFAULT 'optional_addon',
ADD COLUMN IF NOT EXISTS display_context TEXT DEFAULT 'modal',
ADD COLUMN IF NOT EXISTS show_in_flow_step INTEGER DEFAULT NULL;

COMMENT ON COLUMN category_option_groups.group_purpose IS 
  'Propósito semântico do grupo: primary_flavor, size_modifier, required_choice, optional_addon, upsell_suggestion';

COMMENT ON COLUMN category_option_groups.display_context IS 
  'Onde exibir: modal, inline, step (etapa dedicada)';

COMMENT ON COLUMN category_option_groups.show_in_flow_step IS 
  'Ordem no fluxo de compra (NULL = não participa do fluxo)';
```

#### Migração 2: Tabela de Configuração de Fluxo
```sql
CREATE TABLE IF NOT EXISTS flow_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  step_type TEXT NOT NULL CHECK (step_type IN ('size', 'flavor', 'edge', 'dough', 'additionals', 'upsell', 'confirm')),
  step_label TEXT,  -- Label customizado para a etapa
  is_enabled BOOLEAN DEFAULT true,
  is_required BOOLEAN DEFAULT false,
  skip_if_empty BOOLEAN DEFAULT true,
  source_table TEXT,  -- pizza_sizes, pizza_flavors, category_option_groups, etc.
  source_filter JSONB DEFAULT '{}',  -- Filtros adicionais
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(store_id, category_id, step_order)
);

-- RLS
ALTER TABLE flow_configurations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read flow configurations"
ON flow_configurations FOR SELECT
USING (true);

CREATE POLICY "Store owners can manage flow configurations"
ON flow_configurations FOR ALL
USING (is_store_owner(auth.uid(), store_id));

-- Índice para performance
CREATE INDEX IF NOT EXISTS idx_flow_config_category 
ON flow_configurations(category_id, step_order);
```

#### Migração 3: Seed de Configurações Padrão
```sql
-- Função para criar configuração padrão de categoria pizza
CREATE OR REPLACE FUNCTION create_default_pizza_flow()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.category_type = 'pizza' THEN
    INSERT INTO flow_configurations (store_id, category_id, step_order, step_type, step_label, is_required, source_table)
    VALUES
      (NEW.store_id, NEW.id, 1, 'size', 'Escolha o tamanho', true, 'pizza_sizes'),
      (NEW.store_id, NEW.id, 2, 'flavor', 'Escolha os sabores', true, 'pizza_flavors'),
      (NEW.store_id, NEW.id, 3, 'edge', 'Deseja borda recheada?', false, 'pizza_edges'),
      (NEW.store_id, NEW.id, 4, 'dough', 'Tipo de massa', false, 'pizza_doughs'),
      (NEW.store_id, NEW.id, 5, 'additionals', 'Adicionais', false, 'category_option_groups')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger
DROP TRIGGER IF EXISTS trg_create_pizza_flow ON categories;
CREATE TRIGGER trg_create_pizza_flow
AFTER INSERT ON categories
FOR EACH ROW EXECUTE FUNCTION create_default_pizza_flow();
```

### 4.2 Mapeamento de Dados Existentes

```sql
-- Atualizar grupos existentes com propósito correto
UPDATE category_option_groups
SET group_purpose = CASE
  WHEN is_primary = true THEN 'primary_flavor'
  WHEN is_required = true THEN 'required_choice'
  ELSE 'optional_addon'
END
WHERE group_purpose IS NULL OR group_purpose = '';

-- Definir contexto de exibição baseado no tipo
UPDATE category_option_groups
SET display_context = CASE
  WHEN is_primary = true THEN 'step'
  WHEN selection_type = 'single' AND is_required = true THEN 'inline'
  ELSE 'modal'
END
WHERE display_context IS NULL OR display_context = '';
```

---

## 5. FLUXOS DE USUÁRIO

### 5.1 Fluxo Pizza (Completo)

```
┌─────────────────────────────────────────────────────────────────┐
│ CLIENTE CLICA EM "PIZZAS"                                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ ETAPA 1: TAMANHO                                                │
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                │
│ │  PEQUENA    │ │   MÉDIA     │ │   GRANDE    │                │
│ │  R$ 35,00   │ │   R$ 45,00  │ │   R$ 55,00  │                │
│ │  4 fatias   │ │   6 fatias  │ │   8 fatias  │                │
│ │  Até 1 sabor│ │  Até 2 sab. │ │  Até 3 sab. │                │
│ └─────────────┘ └─────────────┘ └─────────────┘                │
│                         ▼ Selecionou                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ ETAPA 2: SABORES (max: 2 para média)                            │
│ ┌─ Salgadas ────────────────────────────────────────┐           │
│ │ [✓] Calabresa        [  ] Frango c/ Catupiry      │           │
│ │ [  ] 4 Queijos       [✓] Portuguesa               │           │
│ └───────────────────────────────────────────────────┘           │
│ ┌─ Especiais (+R$ 5,00) ────────────────────────────┐           │
│ │ [  ] Camarão         [  ] Salmão                  │           │
│ └───────────────────────────────────────────────────┘           │
│                                                                  │
│ Selecionados: 2/2 sabores                                       │
│ Total parcial: R$ 45,00                                         │
│                                                                  │
│ [       PRÓXIMO: BORDA        ]                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ ETAPA 3: BORDA (Opcional)                              🧀       │
│                                                                  │
│ Deseja borda recheada?                                          │
│                                                                  │
│ ┌─────────────────┐ ┌─────────────────┐                         │
│ │ Catupiry        │ │ Cheddar         │                         │
│ │ + R$ 8,00       │ │ + R$ 8,00       │                         │
│ └─────────────────┘ └─────────────────┘                         │
│ ┌─────────────────┐                                             │
│ │ Chocolate       │                                             │
│ │ + R$ 10,00      │                                             │
│ └─────────────────┘                                             │
│                                                                  │
│ [ Sem borda ]    [  PRÓXIMO: FINALIZAR  ]                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ RESUMO DO PEDIDO                                                │
│                                                                  │
│ 🍕 Pizza Média                                                  │
│    • Calabresa + Portuguesa                                     │
│    • Borda: Catupiry (+R$ 8,00)                                 │
│                                                                  │
│ Observações: ___________________________________                │
│                                                                  │
│ Total: R$ 53,00                                                 │
│                                                                  │
│ [       ADICIONAR AO CARRINHO       ]                           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ UPSELL MODAL (Se configurado)                          🥤       │
│                                                                  │
│ Que tal uma bebida?                                             │
│                                                                  │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐                             │
│ │ Coca 2L │ │ Guaraná │ │ Suco    │                             │
│ │ R$ 12   │ │ R$ 10   │ │ R$ 8    │                             │
│ │ [ADD]   │ │ [ADD]   │ │ [ADD]   │                             │
│ └─────────┘ └─────────┘ └─────────┘                             │
│                                                                  │
│ [  Não, obrigado  ]    [  Ver mais bebidas  ]                   │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 Fluxo Produto Padrão (com Adicionais)

```
┌─────────────────────────────────────────────────────────────────┐
│ CLIENTE CLICA EM "X-BURGUER"                                    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ PRODUCT DETAIL DRAWER                                           │
│ ┌───────────────────────────────────────────────────────────┐   │
│ │                      [IMAGEM]                              │   │
│ └───────────────────────────────────────────────────────────┘   │
│                                                                  │
│ X-Burguer                                            R$ 25,00   │
│ Pão brioche, hambúrguer 180g, queijo, salada                    │
│                                                                  │
│ ┌─ Tipo de Pão (Obrigatório) ─────────────────────────────┐    │
│ │ (•) Brioche   ( ) Australiano   ( ) Integral            │    │
│ └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│ ┌─ Ponto da Carne ────────────────────────────────────────┐    │
│ │ (•) Ao ponto   ( ) Bem passado   ( ) Mal passado        │    │
│ └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│ ┌─ Adicionais (até 5) ────────────────────────────────────┐    │
│ │ [ ] Bacon extra    +R$ 5   [ ] Ovo        +R$ 3         │    │
│ │ [ ] Cheddar extra  +R$ 4   [ ] Cebola cri +R$ 2         │    │
│ └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│ Observações: ___________________________________                │
│                                                                  │
│ [−] 1 [+]                                        R$ 25,00       │
│                                                                  │
│ [           ADICIONAR AO CARRINHO           ]                   │
└─────────────────────────────────────────────────────────────────┘
```

### 5.3 Fluxo Standard (Açaí)

```
┌─────────────────────────────────────────────────────────────────┐
│ CLIENTE CLICA EM "AÇAÍ"                                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ TAMANHOS DISPONÍVEIS                                            │
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                │
│ │   300ml     │ │   500ml     │ │   700ml     │                │
│ │  R$ 15,00   │ │  R$ 22,00   │ │  R$ 28,00   │                │
│ └─────────────┘ └─────────────┘ └─────────────┘                │
└─────────────────────────────────────────────────────────────────┘
                              │ Clicou
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ MODAL DE PERSONALIZAÇÃO                                         │
│                                                                  │
│ Açaí 500ml                                           R$ 22,00   │
│                                                                  │
│ ┌─ Complementos (escolha até 3) ──────────────────────────┐    │
│ │ [✓] Granola       [  ] Leite em pó    [✓] Banana       │    │
│ │ [  ] Morango      [✓] Leite condensado [  ] Paçoca     │    │
│ │ Selecionados: 3/3                                       │    │
│ └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│ ┌─ Adicionais (+R$) ──────────────────────────────────────┐    │
│ │ [  ] Nutella +R$ 5   [  ] Ovomaltine +R$ 4             │    │
│ │ [  ] Bis +R$ 3        [  ] Morango +R$ 4               │    │
│ └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│ Total: R$ 22,00                                                 │
│                                                                  │
│ [           ADICIONAR AO CARRINHO           ]                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 6. PLANO DE IMPLEMENTAÇÃO

### Fase 1: Fundação (1-2 dias)
- [ ] Executar migrações de banco
- [ ] Criar hook `useProductConfiguration`
- [ ] Criar componente `OptionGroup` unificado
- [ ] Refatorar `ProductCustomizationModal` para usar novos hooks

### Fase 2: Fluxo de Pizza (2-3 dias)
- [ ] Criar `useProductFlow` hook
- [ ] Refatorar `PizzaFlavorSelectionDrawer`
- [ ] Unificar `EdgeUpsellModal`, `DoughUpsellModal` em etapas do fluxo
- [ ] Implementar skip automático de etapas vazias

### Fase 3: Fluxo Padrão e Standard (1-2 dias)
- [ ] Adaptar `ProductDetailDrawer` para usar `OptionGroup`
- [ ] Implementar inline options para escolhas obrigatórias
- [ ] Conectar `StandardCategoryGrid` ao novo sistema

### Fase 4: Upsell Inteligente (1 dia)
- [ ] Criar `useUpsellTrigger` hook
- [ ] Refatorar `DynamicUpsellModal` para ser mais simples
- [ ] Implementar regras de quando mostrar

### Fase 5: Admin Sync (1-2 dias)
- [ ] Adicionar UI para configurar `flow_configurations`
- [ ] Preview em tempo real
- [ ] Validações de consistência

### Fase 6: Testes e Polish (1 dia)
- [ ] Testes end-to-end dos fluxos
- [ ] Performance tuning
- [ ] Bug fixes

---

## 7. BENCHMARK DE MERCADO - iFood, Anota Aí, Consumer, Abrahão

### 7.1 Estrutura do iFood (API Catalog v2)

**Hierarquia:**
```
Catálogo → Categoria → Item → Grupo de Complementos → Complemento
```

**Grupo de Complementos:**
- `name`: Nome do grupo
- `is_required`: Obrigatório (true/false)
- `min_selections`: Mínimo de escolhas
- `max_selections`: Máximo de escolhas
- Cada complemento pode ter preço R$ 0 ou positivo

**Pizza (modelo especial):**
- 4 grupos obrigatórios: Tamanho, Massa, Borda, Sabor
- Sabores com preço por tamanho
- Frações: permite até 4 sabores (meio a meio, etc.)

### 7.2 Templates de Mercado por Modelo de Negócio

| Modelo | Grupos Típicos | Fonte |
|--------|----------------|-------|
| **Hamburgueria** | Ponto da carne (obrig), Tipo de pão, Proteínas extras, Molhos, Remover itens | Abrahão, iFood |
| **Açaíteria** | Creme base, Frutas grátis, Acompanhamentos (até 8), Adicionais pagos, Caldas | Anota Aí |
| **Sorveteria** | Sabores (obrig), Recipiente, Coberturas, Complementos | Consumer |
| **Cafeteria** | Tipo de leite, Intensidade café, Adicionais, Acompanhamentos | iFood |
| **Restaurante** | Tipo arroz, Acompanhamentos inclusos, Proteína extra, Obs. cozinha | Consumer |

### 7.3 Modos de Exibição

Implementado conforme padrão de mercado:
- **Lista**: Um produto por linha (padrão restaurantes)
- **Grade 2x2**: Produtos lado a lado (padrão açaíterias, pizzarias)

Campo: `categories.display_mode = 'list' | 'grid'`

---

## 8. PRÓXIMOS PASSOS

### ✅ Implementado:
- [x] Templates especializados por modelo de negócio
- [x] Seletor de modo de exibição (Lista/Grade)
- [x] Grupos de opções com mín/máx seleções
- [x] Suporte a itens grátis e pagos no mesmo grupo

### ⏳ Para Implementar:
1. **Fluxo unificado** - ProductFlow.tsx
2. **Prefetch de dados** - Reduzir queries
3. **Sincronização Admin ↔ Cardápio** - Garantir que config reflete

---

**Documento atualizado em: Janeiro 2026**
**Versão: 2.0** 🚀
