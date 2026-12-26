describe("Suite Autenticação – Recuperação de senha", () => {
  it("ST-REC-01 – solicita recuperação de senha em /esqueci-senha", () => {
    cy.clearAllCookies();
    cy.visit("/esqueci-senha");

    cy.contains("h1", "Recuperar sua senha").should("be.visible");
    cy.get("#recuperacao-email").hidratado().type("usuario.sintetico@example.test");
    cy.contains("button", "Solicitar link de recuperação").click();

    cy.get('[role="status"]', { timeout: 15000 })
      .should("be.visible")
      .and("contain.text", "solicitação foi recebida");
  });

  it("ST-REC-02 – recusa /redefinir-senha sem token ou com token malformado", () => {
    cy.visit("/redefinir-senha");
    cy.contains("h1", "Redefinir sua senha").should("be.visible");
    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Link de recuperação inválido");
    cy.get('a[href="/login"]').should("be.visible");
    cy.get('a[href="/esqueci-senha"]').should("be.visible");

    cy.visit("/redefinir-senha?token=token%20com%20espaco");
    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "Link de recuperação inválido");
  });

  it("ST-REC-03 – valida confirmação de senha e rejeita token sintético expirado/inexistente", () => {
    cy.visit("/redefinir-senha?token=token-sintetico-invalido-ci");

    cy.get("#novaSenha").hidratado().type("NovaSenha@123", { log: false });
    cy.get("#confirmarSenha").type("Diferente@123", { log: false });
    cy.contains("button", "Salvar nova senha").click();

    cy.get('[role="alert"]', { timeout: 10000 })
      .should("be.visible")
      .and("contain.text", "As senhas não coincidem");

    // React 19 <form action={action}> reseta inputs não controlados após submit.
    cy.get("#novaSenha").clear().type("NovaSenha@123", { log: false });
    cy.get("#confirmarSenha").clear().type("NovaSenha@123", { log: false });
    cy.contains("button", "Salvar nova senha").click();

    cy.get('[role="alert"]', { timeout: 15000 })
      .should("be.visible")
      .and("contain.text", "Este link é inválido ou expirou");
  });
});
