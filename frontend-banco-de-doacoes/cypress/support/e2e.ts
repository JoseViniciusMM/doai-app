import "./commands";

// shortcut: no `next dev`, o rastreio de desempenho do React lança este erro quando um layout do servidor
// redireciona (ex.: AdminLayout mandando quem não é admin para "/"). Só acontece em modo de desenvolvimento;
// ignorar apenas esta mensagem. Remover se os testes passarem a rodar contra `next build && next start`.
// O mesmo redirecionamento, dentro do Suspense do app/loading.tsx, chega no meio do streaming e o `next dev`
// avisa "Switched to client rendering ... NEXT_REDIRECT"; o navegador segue o redirect normalmente.
Cypress.on("uncaught:exception", (erro) => {
  if (/cannot have a negative time stamp/.test(erro.message)) return false;
  if (/Switched to client rendering[\s\S]*NEXT_REDIRECT/.test(erro.message)) return false;
});
