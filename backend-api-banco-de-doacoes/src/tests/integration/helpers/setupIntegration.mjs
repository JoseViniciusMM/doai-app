import { randomInt, randomUUID } from "node:crypto";
import request from "supertest";
import { disconnectPrisma, getPrisma } from "../../../config/prisma.js";
import MailService from "../../../infra/MailService.js";

export const ORIGIN_INTEGRACAO = "http://localhost:7340";

export function garantirBancoIntegracao() {
  const banco = process.env.TEST_DATABASE_URL && new URL(process.env.TEST_DATABASE_URL);
  if (!banco || banco.pathname !== "/doai_integration_test") {
    throw new Error("Defina TEST_DATABASE_URL para o PostgreSQL descartável doai_integration_test.");
  }
  return banco;
}

export function gerarCPF() {
  const numeros = String(randomInt(100_000_000, 999_999_999)).split("").map(Number);
  for (const peso of [10, 11]) {
    const resto = numeros.reduce((soma, digito, i) => soma + digito * (peso - i), 0) % 11;
    numeros.push(resto < 2 ? 0 : 11 - resto);
  }
  return numeros.join("");
}

export async function limparBanco() {
  garantirBancoIntegracao();
  const prisma = getPrisma();
  const tabelas = await prisma.$queryRaw`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  `;
  const nomes = tabelas
    .map(({ tablename }) => tablename)
    .filter((nome) => nome !== "_prisma_migrations")
    .map((nome) => `"public"."${nome}"`)
    .join(", ");

  if (nomes.length > 0) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${nomes} RESTART IDENTITY CASCADE;`);
  }
}

export async function iniciarAppIntegracao({ rateLimitAtivo = false } = {}) {
  garantirBancoIntegracao();
  Object.assign(process.env, {
    BETTER_AUTH_SECRET: "segredo-sintetico-de-integracao-doai-sem-uso-em-producao",
    BETTER_AUTH_URL: ORIGIN_INTEGRACAO,
    FRONTEND_URL: ORIGIN_INTEGRACAO,
    LOG_ENABLED: "false",
    DISABLED_EMAIL: "true",
    RATE_LIMIT_ATIVO: rateLimitAtivo ? "true" : "false",
  });
  MailService.prototype.enviarLinkRecuperacao = async () => ({ ok: true, disabled: true });
  const { default: app } = await import("../../../app.js");
  return request(app);
}

export async function encerrarIntegracao() {
  await disconnectPrisma();
}

export async function criarUsuarioReal(api, overrides = {}) {
  const sufixo = randomUUID().slice(0, 8);
  const senha = overrides.senha ?? "SenhaForte@123";
  const dados = {
    nome: overrides.nome ?? `Usuário Integração ${sufixo}`,
    email: overrides.email ?? `integracao-${sufixo}@example.test`,
    cpf: overrides.cpf ?? gerarCPF(),
    telefone: overrides.telefone ?? "69999990000",
    cidade: overrides.cidade ?? "Vilhena",
    uf: overrides.uf ?? "RO",
    senha,
  };

  const cadastro = await api.post("/usuario").send(dados);
  if (cadastro.status !== 201) {
    throw new Error(`Falha ao criar usuário de integração (${cadastro.status}): ${JSON.stringify(cadastro.body)}`);
  }

  const login = await api
    .post("/api/auth/sign-in/email")
    .set("Origin", ORIGIN_INTEGRACAO)
    .send({ email: dados.email, password: senha });

  if (login.status !== 200 || !login.body?.token) {
    throw new Error(`Falha ao autenticar usuário de integração (${login.status}): ${JSON.stringify(login.body)}`);
  }

  return {
    id: cadastro.body.data._id,
    email: dados.email,
    nome: dados.nome,
    senha,
    token: login.body.token,
  };
}

export async function promoverAdmin(usuarioId) {
  await getPrisma().usuario.update({
    where: { id: usuarioId },
    data: { perfil: "ADMINISTRADOR", situacao: "ATIVO", cadastro_completo: true },
  });
}

export async function criarCategoriaReal(api, adminToken, overrides = {}) {
  const sufixo = randomUUID().slice(0, 6);
  const res = await api
    .post("/categorias")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      nome: overrides.nome ?? `Categoria Int ${sufixo}`,
      descricao: overrides.descricao ?? "Categoria criada em teste de integração real.",
      ativo: overrides.ativo ?? true,
      ordem: overrides.ordem ?? 1,
    });

  if (res.status !== 201) {
    throw new Error(`Falha ao criar categoria de integração (${res.status}): ${JSON.stringify(res.body)}`);
  }

  return res.body.data;
}
