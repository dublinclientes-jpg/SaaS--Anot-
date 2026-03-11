# Arquitetura Modular — Anotô SaaS

## Estrutura Atual vs. Alvo

### Princípio: Feature-Based Architecture

Organização por **domínio de negócio** (orders, menu, cart, checkout) em vez de tipo técnico (components, hooks, pages).

---

## Estrutura Alvo

```
src/
├── app/                          # Bootstrap, routing, providers
│   ├── App.tsx
│   ├── main.tsx
│   └── providers.tsx             # QueryClient, Auth, Cart, etc.
│
├── modules/                      # Feature modules (domínios)
│   ├── orders/
│   │   ├── components/           # OrdersList, OrderDetailsModal, etc.
│   │   ├── hooks/                # usePendingOrdersCount, etc.
│   │   ├── pages/                # OrdersPage
│   │   └── index.ts              # Barrel exports
│   │
│   ├── menu/
│   │   ├── components/           # CategoryCard, MenuItemWizard, etc.
│   │   ├── hooks/
│   │   ├── pages/                # MenuManagerPage, CategoryEditorPage
│   │   ├── types.ts              # PizzaSize, PizzaFlavor, etc.
│   │   └── index.ts
│   │
│   ├── cart/
│   │   ├── store.ts              # ✅ JÁ FEITO — cartStore.ts (Zustand)
│   │   ├── components/           # CartItem, EmptyCart
│   │   └── index.ts
│   │
│   ├── checkout/
│   │   ├── components/           # LoyaltyRedemption, MinOrderBanner
│   │   ├── pages/                # CheckoutAddress, Payment, Summary
│   │   └── index.ts
│   │
│   ├── storefront/
│   │   ├── components/           # ProductGrid, CategoryTabs, CartDrawer
│   │   ├── hooks/                # useStorefrontData, useStorefrontUI
│   │   ├── pages/                # StorefrontPage
│   │   └── index.ts
│   │
│   ├── pdv/
│   │   ├── components/           # PDVCartPanel, PDVProductGrid
│   │   ├── hooks/                # usePDVData, usePDVCart
│   │   ├── pages/                # PDVPageNew, PDVCheckoutPage
│   │   └── index.ts
│   │
│   ├── financial/
│   │   ├── components/           # FinancialCharts, TransactionsTable
│   │   ├── pages/                # FinancialPage
│   │   └── index.ts
│   │
│   ├── inventory/
│   │   ├── components/           # InventoryManager, StockAdjustment
│   │   ├── pages/                # InventoryPage
│   │   └── index.ts
│   │
│   ├── settings/
│   │   ├── components/           # SettingsGeneralTab, etc.
│   │   ├── pages/                # SettingsPage, sub-pages
│   │   └── index.ts
│   │
│   ├── staff/
│   │   ├── components/           # StaffTable, PermissionsDialog
│   │   ├── hooks/                # useStaffAuth
│   │   ├── pages/                # StaffManagementPage
│   │   └── index.ts
│   │
│   ├── analytics/
│   │   ├── components/           # Charts (Orders, Sales, etc.)
│   │   ├── pages/                # AnalyticsPage
│   │   └── index.ts
│   │
│   ├── auth/
│   │   ├── components/           # LoginModal, SignupModal
│   │   ├── hooks/                # useAuth
│   │   └── index.ts
│   │
│   └── landing/
│       ├── components/           # LandingHero, Pricing, etc.
│       ├── pages/                # Landing
│       └── index.ts
│
├── shared/                       # Cross-cutting concerns
│   ├── ui/                       # shadcn components (button, dialog, etc.)
│   ├── components/               # ErrorBoundary, PageLoader, SEOHead
│   ├── hooks/                    # use-mobile, useTheme, useModalBackHandler
│   ├── lib/                      # formatters, utils, validators
│   ├── types/                    # ✅ JÁ FEITO — types/index.ts (canonical)
│   └── stores/                   # ✅ JÁ FEITO — cartStore.ts (Zustand)
│
├── infrastructure/               # External service integrations
│   ├── supabase/                 # Client, types
│   ├── whatsapp/                 # Edge functions, hooks
│   ├── stripe/                   # Checkout, webhooks
│   └── printnode/                # Printing service
│
└── assets/                       # Static assets (images, fonts)
```

---

## Regras de Dependência

```
modules/X → shared/     ✅ Permitido
modules/X → modules/Y   ⚠️  Somente via barrel exports (index.ts)
shared/   → modules/X   ❌ Proibido
infrastructure/ → shared ✅ Permitido
```

---

## Migração Incremental

### Fase 1 — ✅ Concluída
- [x] Cart migrado para Zustand (`src/stores/cartStore.ts`)
- [x] Tipos canônicos unificados (`src/types/index.ts`)
- [x] Tipos duplicados removidos de `useStorefrontData`, `usePDVData`, `admin/menu/types`

### Fase 2 — Próxima (baixo risco)
- [ ] Mover componentes de `src/components/storefront/` para `src/modules/storefront/components/`
- [ ] Mover componentes de `src/components/orders/` para `src/modules/orders/components/`
- [ ] Mover componentes de `src/components/pdv/` para `src/modules/pdv/components/`
- [ ] Criar barrel exports (`index.ts`) em cada módulo

### Fase 3 — Médio risco
- [ ] Mover hooks para seus módulos respectivos
- [ ] Mover pages para seus módulos
- [ ] Atualizar imports no App.tsx

### Fase 4 — Refinamento
- [ ] Extrair `infrastructure/` de `src/integrations/`
- [ ] Mover `src/lib/` para `src/shared/lib/`
- [ ] Documentar boundaries de módulo

---

## Status

| Refatoração | Status | Impacto |
|---|---|---|
| Cart → Zustand | ✅ Done | Eliminado monolito de 478 linhas |
| Tipos unificados | ✅ Done | Removidas ~20 interfaces duplicadas |
| Reorganização modular | 📋 Documentada | Migração incremental planejada |
