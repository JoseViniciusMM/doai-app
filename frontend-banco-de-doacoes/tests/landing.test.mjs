import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const fonte = readFileSync(new URL("../lib/landing.ts", import.meta.url), "utf8");
const saida = ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
new Function("module", "exports", saida)(modulo, modulo.exports);
const { resumirDoacoes: resumirSorteando, embaralhar } = modulo.exports;
// Sem sorteio (aleatorio = 0.999…), a ordem fica a do feed e os casos abaixo são determinísticos.
const resumirDoacoes = (feed, categorias) => resumirSorteando(feed, categorias, () => 0.999999);

const moveis = { _id: "c1", nome: "Moveis" };
const livros = { _id: "c2", nome: "Livros" };
const brinquedos = { _id: "c3", nome: "Brinquedos" };

function item(id, { cidade = "Cascavel", uf = "PR", categoria = moveis, fotos = [] } = {}) {
  return { _id: id, titulo: `Item ${id}`, cidade, uf, condicao_item: "USADO_BOM", categoria_id: categoria, fotos };
}

function pagina(docs, { totalDocs = docs.length, hasNextPage = false } = {}) {
  return { docs, totalDocs, hasNextPage, limit: 100, totalPages: 1, page: 1, hasPrevPage: false, prevPage: null, nextPage: null };
}

test("conta doações, cidades distintas e itens por categoria quando o feed veio completo", () => {
  const foto = [{ _id: "f", url: "https://doai-imagens.web.fslab.dev/itens/a.jpg", ordem: 1 }];
  const resumo = resumirDoacoes(pagina([
    item("1"),
    item("2", { cidade: " cascavel ", categoria: livros, fotos: foto }),
    item("3", { cidade: "Toledo" }),
  ]), [brinquedos, livros, moveis]);

  assert.equal(resumo.numeros.doacoes, 3);
  assert.equal(resumo.numeros.cidades, 2);
  assert.equal(resumo.destaque._id, "2", "o destaque é o primeiro item com foto");
  assert.deepEqual(resumo.categorias.map(c => [c.nome, c.total]), [["Moveis", 2], ["Livros", 1], ["Brinquedos", 0]]);
});

test("não inventa cidades nem contagens quando há mais páginas", () => {
  const resumo = resumirDoacoes(pagina([item("1")], { totalDocs: 240, hasNextPage: true }), [moveis]);

  assert.equal(resumo.numeros.doacoes, 240);
  assert.equal(resumo.numeros.cidades, null);
  assert.equal(resumo.categorias[0].total, null);
});

test("feed vazio não tem destaque e limita a vitrine a cinco itens", () => {
  assert.equal(resumirDoacoes(pagina([]), []).destaque, null);
  const cheio = resumirDoacoes(pagina(["1", "2", "3", "4", "5", "6"].map(id => item(id))), []);
  assert.equal(cheio.vitrine.length, 5);
  assert.equal(cheio.destaque._id, "1", "sem foto, o destaque é o mais recente");
  assert.ok(!cheio.vitrine.some(item => item._id === "1"), "com itens suficientes, o destaque não se repete na vitrine");
  const poucos = resumirDoacoes(pagina(["1", "2", "3"].map(id => item(id))), []);
  assert.deepEqual(poucos.vitrine.map(item => item._id), ["2", "3", "1"], "com poucos itens, o destaque vai para o fim");
});

test("sorteia destaque e vitrine a cada visita em vez de repetir os mais recentes", () => {
  const foto = [{ _id: "f", url: "https://doai-imagens.web.fslab.dev/itens/a.jpg", ordem: 1 }];
  const docs = ["1", "2", "3", "4", "5", "6", "7", "8"].map(id => item(id, { fotos: foto }));
  const destaques = new Set();
  for (let semente = 0; semente < 40; semente++) {
    let estado = semente + 1;
    const aleatorio = () => ((estado = (estado * 16807) % 2147483647) - 1) / 2147483646;
    const resumo = resumirSorteando(pagina(docs), [], aleatorio);
    destaques.add(resumo.destaque._id);
    assert.equal(resumo.vitrine.length, 5);
    assert.ok(!resumo.vitrine.some(item => item._id === resumo.destaque._id), "o destaque não se repete na vitrine");
  }
  assert.ok(destaques.size > 3, "o destaque varia entre as visitas");
});

test("embaralhar não perde nem duplica itens e não altera a lista original", () => {
  const original = [1, 2, 3, 4, 5];
  const resultado = embaralhar(original, () => 0);
  assert.deepEqual([...resultado].sort(), original);
  assert.deepEqual(original, [1, 2, 3, 4, 5]);
});
