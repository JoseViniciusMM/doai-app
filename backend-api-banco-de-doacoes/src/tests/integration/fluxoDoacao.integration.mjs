import { afterAll, beforeAll, describe, expect, test } from "@jest/globals";
import { getPrisma } from "../../config/prisma.js";
import {
  ORIGIN_INTEGRACAO,
  criarCategoriaReal,
  criarUsuarioReal,
  encerrarIntegracao,
  iniciarAppIntegracao,
  limparBanco,
  promoverAdmin,
} from "./helpers/setupIntegration.mjs";

let api;

beforeAll(async () => {
  api = await iniciarAppIntegracao({ rateLimitAtivo: false });
  await limparBanco();
});

afterAll(async () => {
  await limparBanco();
  await encerrarIntegracao();
});

describe("Integração real — Fluxo completo de categoria, doação, interesse, avaliação, notificações e perfil", () => {
  test("executa o ciclo real de doação de ponta a ponta com PostgreSQL, Prisma e Better Auth", async () => {
    const prisma = getPrisma();

    // 1. Usuários reais com Better Auth
    const admin = await criarUsuarioReal(api, { nome: "Admin Integração" });
    await promoverAdmin(admin.id);
    const adminLogin = await api
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN_INTEGRACAO)
      .send({ email: admin.email, password: admin.senha });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.token;

    const doador = await criarUsuarioReal(api, { nome: "Doador Real", cidade: "Vilhena", uf: "RO" });
    const interessado = await criarUsuarioReal(api, { nome: "Interessado Real", cidade: "Ji-Paraná", uf: "RO" });

    // 2. Categorias: usuário comum bloqueado (403); admin cria e atualiza
    const catProibida = await api
      .post("/categorias")
      .set("Authorization", `Bearer ${doador.token}`)
      .send({ nome: "Proibida Comum" });
    expect(catProibida.status).toBe(403);

    const categoria = await criarCategoriaReal(api, adminToken, { nome: "Eletrodomésticos Integração" });
    const catAtualizada = await api
      .put(`/categorias/${categoria._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ descricao: "Descrição atualizada via integração real" });
    expect(catAtualizada.status).toBe(200);

    const listagemCategorias = await api.get("/categorias");
    expect(listagemCategorias.status).toBe(200);
    expect(listagemCategorias.body.data.docs.some((c) => c._id === categoria._id)).toBe(true);

    // 3. ItemDoacao: criação, listagem filtrada, proteção de autoria e edição
    const criacaoItem = await api
      .post("/itemdoacao")
      .set("Authorization", `Bearer ${doador.token}`)
      .send({
        titulo: "Liquidificador Inox 900W",
        descricao: "Liquidificador em perfeito estado de funcionamento com jarra de vidro.",
        categoria_id: categoria._id,
        condicao_item: "SEMINOVO",
        cidade: "Vilhena",
        uf: "RO",
      });
    expect(criacaoItem.status).toBe(201);
    const itemId = criacaoItem.body.data._id;
    expect(criacaoItem.body.data.status).toBe("DISPONIVEL");

    const buscaPublica = await api.get("/itemdoacao").query({
      busca: "Liquidificador",
      categoria_id: categoria._id,
      uf: "RO",
      cidade: "Vilhena",
    });
    expect(buscaPublica.status).toBe(200);
    expect(buscaPublica.body.data.docs.some((item) => item._id === itemId)).toBe(true);

    const edicaoNaoDono = await api
      .put(`/itemdoacao/${itemId}`)
      .set("Authorization", `Bearer ${interessado.token}`)
      .send({ titulo: "Tentativa Indevida" });
    expect(edicaoNaoDono.status).toBe(403);

    const edicaoDono = await api
      .put(`/itemdoacao/${itemId}`)
      .set("Authorization", `Bearer ${doador.token}`)
      .send({ titulo: "Liquidificador Inox 900W Revisado" });
    expect(edicaoDono.status).toBe(200);
    expect(edicaoDono.body.data.titulo).toBe("Liquidificador Inox 900W Revisado");

    const detalheItem = await api.get(`/itemdoacao/${itemId}`);
    expect(detalheItem.status).toBe(200);
    expect(detalheItem.body.data._id).toBe(itemId);

    // 4. Interesse: doador não pode demonstrar interesse no próprio item; interessado pode e doador aceita
    const interesseProprio = await api
      .post("/interesses")
      .set("Authorization", `Bearer ${doador.token}`)
      .send({ item_id: itemId, mensagem_interessado: "Tentativa própria" });
    expect(interesseProprio.status).toBe(400);

    const criacaoInteresse = await api
      .post("/interesses")
      .set("Authorization", `Bearer ${interessado.token}`)
      .send({ item_id: itemId, mensagem_interessado: "Tenho muito interesse para minha casa." });
    expect(criacaoInteresse.status).toBe(201);
    const interesseId = criacaoInteresse.body.data._id;

    const recebidos = await api
      .get("/interesses/recebidos")
      .set("Authorization", `Bearer ${doador.token}`);
    expect(recebidos.status).toBe(200);
    expect(recebidos.body.data.docs.some((i) => i._id === interesseId)).toBe(true);

    const aceitacao = await api
      .put(`/interesses/${interesseId}/aceitar`)
      .set("Authorization", `Bearer ${doador.token}`)
      .send({ resposta_doador: "Combinado, podemos entregar hoje." });
    expect(aceitacao.status).toBe(200);

    const itemReservado = await prisma.itemDoacao.findUnique({ where: { id: itemId } });
    expect(itemReservado.status).toBe("RESERVADO");
    expect(itemReservado.interesse_aceito_id).toBe(interesseId);

    // 5. Confirmação de entrega -> recebimento -> DOADO + bloqueio de cancelamento pós-doação
    const entrega = await api
      .put(`/itemdoacao/${itemId}/confirmar-entrega`)
      .set("Authorization", `Bearer ${doador.token}`);
    expect(entrega.status).toBe(200);
    expect(entrega.body.data.status).toBe("AGUARDANDO_CONFIRMACAO");

    const recebimento = await api
      .put(`/itemdoacao/${itemId}/confirmar-recebimento`)
      .set("Authorization", `Bearer ${interessado.token}`);
    expect(recebimento.status).toBe(200);
    expect(recebimento.body.data.status).toBe("DOADO");

    const itemDoadoDb = await prisma.itemDoacao.findUnique({ where: { id: itemId } });
    expect(itemDoadoDb.status).toBe("DOADO");
    expect(itemDoadoDb.data_doacao).toBeInstanceOf(Date);

    const cancelarDoado = await api
      .patch(`/itens/${itemId}/cancelar`)
      .set("Authorization", `Bearer ${doador.token}`)
      .send({ motivo: "Tentando cancelar item que já foi entregue e confirmado." });
    expect([400, 409]).toContain(cancelarDoado.status);

    // 6. Avaliação real após conclusão + bloqueio de avaliação duplicada
    const avaliacao = await api
      .post("/avaliacoes")
      .set("Authorization", `Bearer ${interessado.token}`)
      .send({
        item_id: itemId,
        avaliado_id: doador.id,
        nota: 5,
        comentario: "Excelente doador, item em ótimo estado.",
        tipo: "INTERESSADO_PARA_DOADOR",
      });
    expect(avaliacao.status).toBe(201);
    expect(avaliacao.body.data.nota).toBe(5);

    const avaliacaoDuplicada = await api
      .post("/avaliacoes")
      .set("Authorization", `Bearer ${interessado.token}`)
      .send({
        item_id: itemId,
        avaliado_id: doador.id,
        nota: 4,
        tipo: "INTERESSADO_PARA_DOADOR",
      });
    expect(avaliacaoDuplicada.status).toBe(409);

    const listaAvaliacoes = await api
      .get("/avaliacoes")
      .set("Authorization", `Bearer ${interessado.token}`);
    expect(listaAvaliacoes.status).toBe(200);
    expect(listaAvaliacoes.body.data.docs.some((a) => a._id === avaliacao.body.data._id)).toBe(true);

    // 7. Notificações geradas no banco + atualização de perfil persistida
    const notificacoesDoador = await api
      .get("/notificacoes")
      .set("Authorization", `Bearer ${doador.token}`);
    expect(notificacoesDoador.status).toBe(200);
    expect(notificacoesDoador.body.data.docs.length).toBeGreaterThanOrEqual(1);

    const atualizarPerfil = await api
      .put("/perfil")
      .set("Authorization", `Bearer ${interessado.token}`)
      .send({ bio: "Bio atualizada em teste de integração." });
    expect(atualizarPerfil.status).toBe(200);

    const perfilPersistido = await api
      .get("/perfil")
      .set("Authorization", `Bearer ${interessado.token}`);
    expect(perfilPersistido.status).toBe(200);
    expect(perfilPersistido.body.data.bio).toBe("Bio atualizada em teste de integração.");
  });
});
