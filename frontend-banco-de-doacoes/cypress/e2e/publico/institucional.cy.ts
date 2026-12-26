describe("Suite Público – Navegação institucional e busca anônima", () => {
  beforeEach(() => {
    cy.clearAllCookies();
  });

  it("ST-PUB-01 – carrega a página inicial pública e atalho para explorar doações", () => {
    cy.visit("/");

    cy.contains("a", "Doaí").should("be.visible");
    cy.get('a[href="/busca"]').first().should("be.visible");
    cy.get('a[href="/ajuda"]').first().should("be.visible");
  });

  it("ST-PUB-02 – exibe Central de Ajuda, Termos de Uso e Política de Privacidade sem exigir login", () => {
    cy.visit("/ajuda");
    cy.location("pathname").should("eq", "/ajuda");
    cy.contains("Encontrar e receber").should("be.visible");

    cy.visit("/termos");
    cy.location("pathname").should("eq", "/termos");
    cy.contains("h1", "Termos de Uso").should("be.visible");
    cy.get('a[href="/privacidade"]').should("be.visible");

    cy.visit("/privacidade");
    cy.location("pathname").should("eq", "/privacidade");
    cy.contains("h1", "Política de Privacidade").should("be.visible");
    cy.get('a[href="/termos"]').should("be.visible");
  });

  it("ST-PUB-03 – permite abrir /busca sem autenticação com formulário e resultados", () => {
    cy.visit("/busca");
    cy.location("pathname").should("eq", "/busca");

    cy.contains("h1", "Encontre algo que faça diferença.").should("be.visible");
    cy.get('form[aria-label="Filtros das doações"]').should("be.visible");
    cy.get('section[aria-labelledby="busca-resultados-titulo"]', { timeout: 15000 }).should("exist");
  });
});
