# Implementation Roadmap (SaaS Profissional)

## Fase 1 — Organização e padrão (curto prazo)

- [x] Centralizar config de ambiente (`src/shared/config/env.ts`).
- [x] Introduzir client de Edge Function para staff auth (`src/shared/lib/api/staffAuthApi.ts`).
- [x] Migrar fluxos críticos de staff para client central (login, verify, create/update password).
- [x] Remover URLs hardcoded em integrações críticas (PrintNode e staff).
- [ ] Criar wrappers para billing e WhatsApp seguindo o mesmo padrão.

## Fase 2 — Governança de produto (médio prazo)

- [ ] Padronizar estados de carregamento/erro com design system.
- [ ] Consolidar roteamento por domínio (`/dashboard`, `/storefront`, `/superadmin`).
- [ ] Definir contracts de API por domínio (tipos e erros padronizados).
- [ ] Revisar dados legados e remover código órfão.

## Fase 3 — Maturidade SaaS (médio/longo)

- [ ] Observabilidade (logs estruturados, métricas e alertas).
- [ ] Testes E2E dos fluxos críticos de receita.
- [ ] Hardening de segurança (CORS restritivo, auditoria e rotação de segredos).
- [ ] Otimização de escala (cache público, RPC otimizada e fila para integrações).

## Critérios de prontidão

- Configuração sem hardcode sensível no frontend.
- Fluxos críticos com API layer única.
- Regras de acesso e políticas documentadas.
- Build/lint/test estáveis em CI.
