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

describe("Integração real — Denúncias, moderação administrativa, auditoria e métricas", () => {
  test("fluxo completo de denúncia, cancelamento admin, bloqueio/desbloqueio, auditoria e métricas reais", async () => {
    const prisma = getPrisma();

    // 1. Criar usuários reais e promover administrador
    const admin = await criarUsuarioReal(api, { nome: "Admin Moderação" });
    await promoverAdmin(admin.id);
    const adminLogin = await api
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN_INTEGRACAO)
      .send({ email: admin.email, password: admin.senha });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.token;

    const doador = await criarUsuarioReal(api, { nome: "Doador Moderado" });
    const denunciante = await criarUsuarioReal(api, { nome: "Denunciante Real" });

    // 2. Usuário comum não acessa rotas administrativas
    for (const rota of ["/admin/denuncias", "/admin/metricas", "/admin/administracoes"]) {
      const resposta = await api.get(rota).set("Authorization", `Bearer ${denunciante.token}`);
      expect(resposta.status).toBe(403);
    }

    // 3. Criar categoria e 2 itens reais (1 denunciado, 1 cancelado diretamente pelo admin)
    const categoria = await criarCategoriaReal(api, adminToken, { nome: "Moderação Integração" });
    const criarItem = async (titulo) => {
      const res = await api
        .post("/itemdoacao")
        .set("Authorization", `Bearer ${doador.token}`)
        .send({
          titulo,
          descricao: "Descrição detalhada para validação de moderação em banco real.",
          categoria_id: categoria._id,
          condicao_item: "USADO_BOM",
          cidade: "Vilhena",
          uf: "RO",
        });
      expect(res.status).toBe(201);
      return res.body.data._id;
    };

    const itemDenunciadoId = await criarItem("Item com Denúncia Real");
    const itemCancelamentoDiretoId = await criarItem("Item para Cancelamento Admin");

    // 4. Autodenúncia deve falhar; denúncia válida contra item é criada
    const autodenuncia = await api
      .post("/denuncias")
      .set("Authorization", `Bearer ${denunciante.token}`)
      .send({
        tipo_alvo: "USUARIO",
        alvo_usuario_id: denunciante.id,
        motivo: "SPAM",
      });
    expect([400, 403, 409]).toContain(autodenuncia.status);

    const criarDenuncia = await api
      .post("/denuncias")
      .set("Authorization", `Bearer ${denunciante.token}`)
      .send({
        tipo_alvo: "ITEM",
        alvo_item_id: itemDenunciadoId,
        motivo: "SPAM",
        descricao: "Anúncio repetido para teste real de moderação.",
      });
    expect(criarDenuncia.status).toBe(201);
    const denunciaId = criarDenuncia.body.data._id;

    // 5. Admin lista e resolve denúncia como PROCEDENTE
    const listaAdminDenuncias = await api
      .get("/admin/denuncias")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listaAdminDenuncias.status).toBe(200);
    expect(listaAdminDenuncias.body.data.docs.some((d) => d._id === denunciaId)).toBe(true);

    const resolver = await api
      .put(`/admin/denuncias/${denunciaId}/resolver`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        resultado_denuncia: "PROCEDENTE",
        resposta_administrativa: "Denúncia procedente verificada em moderação.",
        acao_tomada: "Item removido da listagem pública.",
      });
    expect(resolver.status).toBe(200);

    const denunciaDb = await prisma.denuncia.findUnique({ where: { id: denunciaId } });
    expect(denunciaDb.status).toBe("PROCEDENTE");

    // 6. Admin cancela o segundo item
    const cancelarAdmin = await api
      .put(`/admin/itens/${itemCancelamentoDiretoId}/cancelar`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ motivo: "Cancelamento administrativo em teste real de integração." });
    expect(cancelarAdmin.status).toBe(200);

    const itemCanceladoDb = await prisma.itemDoacao.findUnique({ where: { id: itemCancelamentoDiretoId } });
    expect(itemCanceladoDb.status).toBe("CANCELADO");

    // 7. Admin bloqueia usuário, valida revogação/bloqueio e depois desbloqueia
    const bloquear = await api
      .put(`/admin/usuarios/${doador.id}/bloquear`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ justificativa: "Suspensão temporária em teste real de auditoria." });
    expect(bloquear.status).toBe(200);

    const usuarioBloqueadoDb = await prisma.usuario.findUnique({ where: { id: doador.id } });
    expect(usuarioBloqueadoDb.situacao).toBe("SUSPENSO");

    const perfilTokenAntigo = await api
      .get("/perfil")
      .set("Authorization", `Bearer ${doador.token}`);
    expect([401, 403, 498]).toContain(perfilTokenAntigo.status);

    const loginEnquantoSuspenso = await api
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN_INTEGRACAO)
      .send({ email: doador.email, password: doador.senha });
    expect(loginEnquantoSuspenso.status).not.toBe(200);

    const desbloquear = await api
      .put(`/admin/usuarios/${doador.id}/desbloquear`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ resposta_administrativa: "Conta reativada após verificação." });
    expect(desbloquear.status).toBe(200);

    const usuarioAtivoDb = await prisma.usuario.findUnique({ where: { id: doador.id } });
    expect(usuarioAtivoDb.situacao).toBe("ATIVO");

    const novoLogin = await api
      .post("/api/auth/sign-in/email")
      .set("Origin", ORIGIN_INTEGRACAO)
      .send({ email: doador.email, password: doador.senha });
    expect(novoLogin.status).toBe(200);

    // 8. Trilha de auditoria e métricas reais
    const auditoria = await api
      .get("/admin/administracoes")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ limite: 20 });
    expect(auditoria.status).toBe(200);
    const tipos = new Set(auditoria.body.data.docs.map((a) => a.tipo_acao));
    expect(tipos.has("RESOLUCAO_DENUNCIA")).toBe(true);
    expect(tipos.has("CANCELAMENTO_ITEM")).toBe(true);
    expect(tipos.has("BLOQUEIO_USUARIO")).toBe(true);
    expect(tipos.has("DESBLOQUEIO_USUARIO")).toBe(true);

    const metricas = await api
      .get("/admin/metricas")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(metricas.status).toBe(200);
    expect(metricas.body.data.usuarios).toBe(3);
    expect(metricas.body.data.ativos).toBe(3);
    expect(metricas.body.data.itens_por_status.CANCELADO).toBe(2);
    expect(metricas.body.data.denuncias_por_status.PROCEDENTE).toBe(1);
  });
});
