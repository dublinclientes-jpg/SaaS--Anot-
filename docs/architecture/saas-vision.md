# SaaS Vision — Anotô Platform

## Objetivo do produto
Transformar o sistema em uma plataforma SaaS profissional para negócios de alimentação (restaurante, pizzaria, hamburgueria, açaí etc.) com três superfícies integradas:

1. **Landing e aquisição** (site público)
2. **Painel administrativo (backoffice)**
3. **Cardápio digital + jornada de pedido (storefront)**

## Princípios de arquitetura

- **Tenant-first**: toda regra de negócio gira em torno de `store_id`.
- **Camadas claras**: UI -> hooks/services -> API/Edge -> DB.
- **Segurança por padrão**: RLS + views públicas seguras + funções privilegiadas apenas no backend.
- **Escalabilidade pragmática**: cache, RPCs e filas para integrações externas.
- **Evolução contínua**: modularização incremental em vez de big-bang rewrite.

## Mapa de domínios

- **Auth & Access**: auth de owner/admin, staff auth operacional, roles e permissões.
- **Catalog**: categorias, produtos, preços, opções e fluxos (pizza/itens padrão/bebidas).
- **Orders**: carrinho, checkout, pedidos, status e impressão.
- **CRM**: avaliações, cupons, fidelidade e campanhas.
- **Billing**: assinatura, checkout, portal e webhooks.
- **Integrations**: WhatsApp, PrintNode e demais conectores.

## Estado-alvo de organização (repo)

- `src/modules/*` para domínios de negócio.
- `src/shared/config/*` para ambiente e configuração centralizada.
- `src/shared/lib/api/*` para clients de integração com Edge Functions.
- `src/infrastructure/*` para SDKs e adaptadores de plataforma.
- `docs/architecture/*` para decisões e roadmap.

## Resultado esperado

Um produto com padrão de aplicação grande:

- UX consistente
- autorização coerente
- backend previsível
- integração padronizada
- código sustentável para múltiplos times
