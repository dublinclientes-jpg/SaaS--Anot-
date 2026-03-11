# 📋 SISTEMA DE CARDÁPIO DIGITAL v3 - GUIA DE IMPLEMENTAÇÃO

**Data**: 06/02/2026  
**Versão**: 3.0  
**Status**: ✅ ARQUITETURA REFATORADA

---

## 📊 RESUMO DA ARQUITETURA

### Fluxo Unificado

O sistema foi refatorado para usar um fluxo integrado e simplificado:

1. **Pizza Flow**: `PizzaFlowDrawer` - Drawer único que integra todos os steps (sabores → borda → massa → notas → carrinho)
2. **Standard Products**: `ProductCustomizationModal` - Modal para produtos com adicionais
3. **Simple Products**: `ProductDetailDrawer` - Drawer para produtos simples
4. **Upsell System**: `DynamicUpsellModal` - Sistema de upsell baseado em triggers de categoria

### Arquivos Principais

| Arquivo | Descrição |
|---------|-----------|
| `useUnifiedProductFlow.tsx` | Hook central que gerencia qual modal/drawer abrir |
| `PizzaFlowDrawer.tsx` | Fluxo completo de pizza com steps internos |
| `ProductCustomizationModal.tsx` | Modal para produtos com grupos de opções |
| `ProductDetailDrawer.tsx` | Drawer simples para produtos sem customização |
| `DynamicUpsellModal.tsx` | Sistema de upsell configurável |
| `CartDrawer.tsx` | Drawer lateral do carrinho (mobile) |

---

## 🔄 FLUXO DE COMPRA

### 1. Pizza

```
Usuário clica em tamanho → PizzaFlowDrawer abre
  ↓
  Step 1: Escolha de sabores
  ↓
  Step 2: Escolha de borda (se houver)
  ↓
  Step 3: Escolha de massa (se houver)
  ↓
  Step 4: Observações
  ↓
  Adiciona ao carrinho → CartDrawer abre automaticamente
```

### 2. Produto com Customização (Açaí, Hambúrguer)

```
Usuário clica no produto → ProductCustomizationModal abre
  ↓
  Grupos de opções inline
  ↓
  Observações
  ↓
  Adiciona ao carrinho
  ↓
  Verifica upsell → DynamicUpsellModal (se configurado)
  ↓
  CartDrawer abre automaticamente
```

### 3. Produto Simples

```
Usuário clica no produto → ProductDetailDrawer abre
  ↓
  Quantidade
  ↓
  Adiciona ao carrinho
  ↓
  Verifica upsell → DynamicUpsellModal (se configurado)
  ↓
  CartDrawer abre automaticamente
```

---

## 🗄️ ESTRUTURA DO BANCO DE DADOS

### Tabelas Principais

- `categories` - Categorias com `category_type` (padrao, pizza, standard, beverages)
- `pizza_sizes`, `pizza_flavors`, `pizza_edges`, `pizza_doughs` - Configuração de pizzas
- `category_option_groups`, `category_option_items` - Grupos de opções para customização
- `upsell_modals` - Configuração de modais de upsell por categoria

### Tipos de Categoria

| `category_type` | Descrição | Componente |
|-----------------|-----------|------------|
| `padrao` | Produtos simples | `ProductGrid` → `ProductDetailDrawer` |
| `pizza` | Pizzas | `PizzaSizeGrid` → `PizzaFlowDrawer` |
| `standard` | Montáveis | `StandardCategoryGrid` → `ProductCustomizationModal` |
| `beverages` | Bebidas | `BeverageTypesGrid` |

---

## 📁 ARQUIVOS REMOVIDOS (Consolidados)

Os seguintes arquivos foram removidos pois sua lógica foi integrada ao `PizzaFlowDrawer`:

- ~~`ProductFlowController.tsx`~~ - Substituído por `PizzaFlowDrawer`
- ~~`UpsellController.tsx`~~ - Não utilizado (usamos `DynamicUpsellModal`)
- ~~`useProductFlow.tsx`~~ - Substituído por `useUnifiedProductFlow`
- ~~`PizzaDoughSelectionDrawer.tsx`~~ - Integrado ao `PizzaFlowDrawer`

---

## 🎯 PONTOS IMPORTANTES

### Carrinho Automático

Após qualquer fluxo de adição ao carrinho, o `CartDrawer` abre automaticamente usando:

```tsx
const { openCartDrawer } = useCart();

// Após addToCart
openCartDrawer();
```

### Sistema de Upsell

O upsell é verificado após adicionar ao carrinho:

```tsx
// Busca modais de upsell para a categoria
const { data: upsellModals } = await supabase
  .from("upsell_modals")
  .select("id")
  .eq("trigger_category_id", categoryId)
  .eq("is_active", true);

if (upsellModals?.length > 0) {
  setShowUpsell(true);
} else {
  openCartDrawer(); // Vai direto pro carrinho
}
```

### Context do Carrinho

O `EnhancedCartContext` agora inclui:

```tsx
interface CartContextType {
  // ... items, addToCart, etc
  isCartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
}
```

---

## 🔧 CONFIGURAÇÃO DE UPSELL

### Tipos de Modal

| `content_type` | Descrição |
|----------------|-----------|
| `drink` | Sugere bebidas |
| `pizza_edges` | Sugere bordas |
| `pizza_doughs` | Sugere massas |
| `additionals` | Sugere adicionais |
| `combo` | Combo personalizado |

### Campos Configuráveis

- `title` - Título do modal
- `description` - Descrição
- `button_text` - Texto do botão principal
- `secondary_button_text` - Texto do botão secundário
- `icon` - Emoji do modal
- `max_products` - Quantidade máxima de produtos a mostrar
- `primary_redirect_category_id` - Redireciona para categoria ao clicar
- `secondary_redirect_category_id` - Redireciona no botão secundário

---

## 📱 RESPONSIVIDADE

### Mobile
- Carrinho abre como drawer lateral (`CartDrawer`)
- Fluxos usam fullscreen drawers

### Desktop
- Carrinho abre como página completa (`/carrinho`)
- Modais usam overlay central

O comportamento é controlado pelo hook `useIsMobile()`:

```tsx
const isMobile = useIsMobile();

const handleCartClick = () => {
  if (isMobile) {
    openCartDrawer(); // Drawer lateral
  } else {
    navigate(`/cardapio/${slug}/carrinho`); // Página completa
  }
};
```
