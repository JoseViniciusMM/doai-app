import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function ambiente({ token = "sessao-sintetica", sessaoValida = true, status = 201 } = {}) {
  const chamadas = [];
  function modulo(path, require) {
    const code = ts.transpileModule(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const contexto = {
      exports: {}, require, URL, File, Blob, Response, FormData, Uint8Array, AbortSignal,
      process: { env: { NEXT_PUBLIC_API_URL: "http://api.local" } },
      console: { error() {} },
      fetch: async (url, options) => {
        chamadas.push({ url: String(url), options });
        return Response.json(status === 201 ? { _id: "r1" } : { message: "Limite de relatos atingido." }, { status });
      },
    };
    vm.runInNewContext(code, contexto);
    return contexto.exports;
  }
  const semImport = (nome) => { throw new Error(nome); };
  const validacao = modulo("lib/doacao-validation.ts", semImport);
  const mesmaOrigem = modulo("lib/mesma-origem.ts", semImport);
  const reportes = modulo("lib/reportes.ts", semImport);
  const rota = modulo("app/api/reportes/route.ts", (nome) => {
    if (nome === "@/lib/auth-server") return { getToken: async () => token, validarSessaoNativa: async () => sessaoValida };
    if (nome === "@/lib/doacao-validation") return validacao;
    if (nome === "@/lib/mesma-origem") return mesmaOrigem;
    if (nome === "@/lib/reportes") return reportes;
    throw new Error(nome);
  });
  return { executar: (pedido) => rota.POST(pedido), chamadas };
}

function pedido({ origin = "http://127.0.0.1:5182", fotos = 1, campos = {} } = {}) {
  const body = new FormData();
  body.set("categoria", "ERRO_TELA");
  body.set("descricao", "O botão de salvar não responde.");
  for (const [campo, valor] of Object.entries(campos)) body.set(campo, valor);
  for (let i = 0; i < fotos; i++) body.append("fotos", new File(["imagem"], `print-${i}.png`, { type: "image/png" }));
  return new Request("http://localhost:5182/api/reportes", {
    method: "POST",
    headers: { host: "127.0.0.1:5182", ...(origin ? { origin } : {}) },
    body,
  });
}

test("relato só sai com sessão válida e da mesma origem", async () => {
  for (const [opcoes, origin, status] of [[{ token: null }, undefined, 401], [{ sessaoValida: false }, undefined, 401], [{}, "https://ataque.local", 403]]) {
    const app = ambiente(opcoes);
    assert.equal((await app.executar(pedido(origin ? { origin } : {}))).status, status);
    assert.equal(app.chamadas.length, 0, "nada chega à API");
  }
});

test("encaminha à API com Bearer, só campos conhecidos e as fotos", async () => {
  const app = ambiente();
  const resposta = await app.executar(pedido({ fotos: 2, campos: { pagina: "/busca", usuario_id: "outro", status: "RESOLVIDO" } }));
  assert.equal(resposta.status, 200);
  assert.equal((await resposta.json()).sucesso, true);
  const [chamada] = app.chamadas;
  assert.equal(chamada.url, "http://api.local/reportes");
  assert.equal(chamada.options.headers.Authorization, "Bearer sessao-sintetica");
  assert.deepEqual([...chamada.options.body.keys()].sort(), ["categoria", "descricao", "fotos", "fotos", "pagina"]);
});

test("recusa mais de 3 fotos e arquivo que não é imagem sem chamar a API", async () => {
  const app = ambiente();
  assert.equal((await app.executar(pedido({ fotos: 4 }))).status, 400);
  const svg = new FormData();
  svg.set("categoria", "ERRO_TELA");
  svg.set("descricao", "O botão de salvar não responde.");
  svg.append("fotos", new File(["<svg/>"], "x.svg", { type: "image/svg+xml" }));
  const resposta = await app.executar(new Request("http://localhost:5182/api/reportes", { method: "POST", headers: { host: "127.0.0.1:5182", origin: "http://127.0.0.1:5182" }, body: svg }));
  assert.equal(resposta.status, 400);
  assert.equal(app.chamadas.length, 0);
});

test("limite de relatos da API chega à pessoa com a mensagem dela", async () => {
  const resposta = await ambiente({ status: 429 }).executar(pedido());
  assert.equal(resposta.status, 429);
  assert.equal((await resposta.json()).mensagem, "Limite de relatos atingido.");
});
