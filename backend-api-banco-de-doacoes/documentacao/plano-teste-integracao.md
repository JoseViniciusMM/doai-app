# Plano de Testes de Integração Reais (PostgreSQL + Prisma + Better Auth)

## Objetivo

Validar o comportamento ponta a ponta da API Doaí em ambiente real (HTTP via `supertest(app)` + Express + Better Auth + Prisma + PostgreSQL), sem mocks de repositórios, serviços ou autenticação.

## Suítes configuradas

| Arquivo | Escopo principal |
|---|---|
| `src/tests/integration/betterAuth.integration.mjs` | Cadastro real, geração de `issuer`, login com cookie/sessão, recuperação de senha com revogação de sessões, limite de payload (`413`) e rate limiting real (`429`). |
| `src/tests/integration/fluxoDoacao.integration.mjs` | Ciclo completo de domínio: criação/listagem de categorias, publicação/filtro/edição de item, proteção de autoria (`403`), manifestação e aceitação de interesse (`RESERVADO`), confirmação de entrega e recebimento (`DOADO`), bloqueio de cancelamento pós-doação, avaliação única após conclusão, geração real de notificações e atualização de perfil. |
| `src/tests/integration/denunciaAdmin.integration.mjs` | Bloqueio RBAC de rotas `/admin/*` para usuário comum (`403`), criação de denúncia real, resolução administrativa (`PROCEDENTE`), cancelamento administrativo de item, suspensão (revogando sessões) e reativação de usuário, conferência da trilha de auditoria em `/admin/administracoes` e consistência de `/admin/metricas`. |

## Pré-requisitos e isolamento

- Banco descartável dedicado apontado por `TEST_DATABASE_URL` terminando obrigatoriamente em `/doai_integration_test` (trava de segurança em `setupIntegration.mjs` para impedir execução em banco de desenvolvimento ou produção).
- Migrations aplicadas via `npm run db:migrate:deploy` antes da suíte.
- Limpeza entre suítes via `limparBanco()` (`TRUNCATE ... RESTART IDENTITY CASCADE` preservando `_prisma_migrations`).

## Execução

```sh
# 1. Aplicar migrations no banco descartável de integração
npm run db:migrate:deploy

# 2. Executar todas as suítes de integração em série (--runInBand)
npm run test:integration
```

No GitLab CI, o job `integration-test` executa automaticamente essas etapas contra o serviço `postgres:18-alpine` em Merge Requests para `dev`/`main` e em pushes para `dev` e `main`.
