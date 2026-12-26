import { criarAnuncio, criarPessoa, unico } from "../../support/api";

describe("Suite Perfil – Edição, Meus anúncios, Solicitações e Notificações", () => {
  it("ST-PRF-01 – edita nome e bio no perfil e persiste após recarregar", () => {
    const novoNome = `Perfil Atualizado ${unico()}`;
    const novaBio = "Pessoa doadora de Vilhena participando dos testes E2E.";

    criarPessoa("Perfil Edição").then((pessoa) => {
      cy.usarSessao(pessoa.token);
      cy.visit("/perfil/editar");

      cy.contains("h1", "Editar perfil").should("be.visible");
      cy.get("#perfil-nome").hidratado().clear().type(novoNome);
      cy.get("#perfil-bio").clear().type(novaBio);
      cy.contains("button", "Salvar alterações").click();

      cy.get('[role="status"]', { timeout: 15000 }).should("be.visible");

      cy.reload();
      cy.get("#perfil-nome").should("have.value", novoNome);
      cy.get("#perfil-bio").should("have.value", novaBio);
    });
  });

  it("ST-PRF-02 – lista anúncio próprio em Meus anúncios e renderiza Solicitações e Notificações", () => {
    const titulo = `Anúncio Perfil QA ${unico()}`;

    criarPessoa("Perfil Listagens").then((pessoa) => {
      criarAnuncio(pessoa, titulo).then(() => {
        cy.usarSessao(pessoa.token);

        cy.visit("/perfil/meus-anuncios");
        cy.contains("h1", "Meus anúncios").should("be.visible");
        cy.contains("h3", titulo, { timeout: 15000 }).should("be.visible");

        cy.visit("/perfil/minhas-solicitacoes");
        cy.contains("h1", "Minhas solicitações").should("be.visible");

        cy.visit("/perfil/notificacoes");
        cy.contains("h1", "Notificações").should("be.visible");
      });
    });
  });
});
