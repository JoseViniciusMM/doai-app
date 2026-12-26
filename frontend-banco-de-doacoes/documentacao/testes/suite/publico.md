# Suíte E2E — Páginas Públicas (`cypress/e2e/publico/`)

## Arquivo coberto

- `cypress/e2e/publico/institucional.cy.ts`:
  - **ST-PUB-01:** carregamento da landing page `/` para visitantes anônimos com identidade visual Doaí e links de navegação para `/busca` e `/ajuda`.
  - **ST-PUB-02:** acesso público sem redirecionamento para `/login` às páginas `/ajuda`, `/termos` e `/privacidade` com navegação cruzada íntegra.
  - **ST-PUB-03:** carregamento público de `/busca` com formulário de filtros e seção de resultados visível sem autenticação.

## Critérios de aceitação

- Visitantes não autenticados acessam todas as páginas públicas sem erros HTTP ou redirecionamento indevido para `/login`.
