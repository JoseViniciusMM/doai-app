# Suíte E2E — Área do Usuário e Perfil (`cypress/e2e/perfil/`)

## Arquivos cobertos

- `cypress/e2e/perfil/pessoa-sintetica.cy.ts`: criação de pessoa sintética autenticada via API de suporte.
- `cypress/e2e/perfil/gestao-perfil.cy.ts`:
  - **ST-PRF-01:** edição persistente de nome e biografia em `/perfil/editar` com recarregamento completo da página.
  - **ST-PRF-02:** exibição de anúncio publicado pelo próprio usuário em `/perfil/meus-anuncios` e carregamento autenticado de `/perfil/minhas-solicitacoes` e `/perfil/notificacoes`.
- `cypress/e2e/perfil/desativar-conta.cy.ts`: abertura/cancelamento do diálogo e desativação da própria conta em `/perfil/editar`.
- `cypress/e2e/perfil/minhas-avaliacoes.cy.ts`: consulta de avaliações feitas e recebidas após doação concluída.
- `cypress/e2e/perfil/minhas-denuncias.cy.ts`: listagem isolada ao autor, edição, retirada, paginação, resultados procedente/improcedente e bloqueio sem sessão.

## Critérios de aceitação

- Alterações de perfil persistem entre recarregamentos.
- Rotas protegidas permanecem inacessíveis sem sessão válida.
