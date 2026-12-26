# Suíte E2E — Autenticação (`cypress/e2e/auth/`)

## Arquivos cobertos

- `cypress/e2e/auth/login.cy.ts`: exibição do formulário de login, autenticação por e-mail/senha com usuário sintético criado via API e gravação do cookie `doai_token`.
- `cypress/e2e/auth/cadastro.cy.ts`: fluxo completo de cadastro de conta com CPF válido gerado dinamicamente, política de senha e redirecionamento para `/login?cadastro=sucesso` (sem autenticar automaticamente, mantendo `doai_token` ausente).
- `cypress/e2e/auth/recuperacao-senha.cy.ts`:
  - **ST-REC-01:** solicitação de recuperação de senha em `/esqueci-senha` com feedback neutro (`role="status"`).
  - **ST-REC-02:** recusa imediata de `/redefinir-senha` sem token ou com token malformado (`role="alert"` + atalhos para `/login` e `/esqueci-senha`).
  - **ST-REC-03:** validação de confirmação de senha divergente e rejeição segura de token inexistente/expirado em `/redefinir-senha`.

## Critérios de aceitação

- Os cenários de `login.cy.ts` e `cadastro.cy.ts` criam massa sintética via `criarContaSintetica()`, e `recuperacao-senha.cy.ts` utiliza e-mail e token sintéticos exclusivos de teste (nenhuma conta fixa ou segredo de produção).
- Mensagens de recuperação nunca expõem se um e-mail existe na base.
