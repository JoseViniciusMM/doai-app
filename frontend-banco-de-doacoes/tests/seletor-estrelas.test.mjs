import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const JSX = {
  jsx: (type, props, key) => ({ type, props: { ...props, ...(key === undefined ? {} : { key }) } }),
  jsxs: (type, props, key) => ({ type, props: { ...props, ...(key === undefined ? {} : { key }) } }),
};

function busca(elemento, predicado, achados = []) {
  if (Array.isArray(elemento)) { for (const filho of elemento) busca(filho, predicado, achados); return achados; }
  if (!elemento || typeof elemento !== "object" || !("type" in elemento)) return achados;
  if (predicado(elemento)) achados.push(elemento);
  busca(elemento.props?.children, predicado, achados);
  return achados;
}

function carregar(props) {
  const estados = [];
  let cursor = 0;
  const contexto = {
    exports: {},
    require(nome) {
      if (nome === "react") return {
        useState(inicial) {
          const i = cursor++;
          if (!(i in estados)) estados[i] = inicial;
          return [estados[i], (valor) => { estados[i] = valor; }];
        },
      };
      if (nome === "react/jsx-runtime") return JSX;
      if (nome === "lucide-react") return { Star: "Star" };
      if (nome === "@/lib/utils") return { cn: (...classes) => classes.filter(Boolean).join(" ") };
      throw new Error(`Import inesperado: ${nome}`);
    },
  };
  const fonte = readFileSync(new URL("../components/shared/seletor-estrelas.tsx", import.meta.url), "utf8");
  vm.runInNewContext(ts.transpileModule(fonte, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, contexto);
  return () => { cursor = 0; return contexto.exports.SeletorEstrelas(props); };
}

const botao = (view, n) => busca(view, (e) => e.type === "button" && e.props["aria-label"] === `Nota ${n}`)[0];
const acesas = (view) => busca(view, (e) => e.type === "Star" && e.props.className.includes("fill-amber-400")).length;
const campo = (view) => busca(view, (e) => e.type === "input")[0];

test("estrelas acendem no hover e o clique fixa a nota enviada pelo formulário", () => {
  const render = carregar({ name: "nota" });
  let view = render();
  assert.equal(acesas(view), 0);
  assert.equal(campo(view).props.required, true, "sem nota o navegador barra o envio");
  assert.equal(campo(view).props.value, "");

  botao(view, 3).props.onMouseEnter();
  view = render();
  assert.equal(acesas(view), 3, "passar o mouse na terceira acende três");

  botao(view, 4).props.onClick();
  view.props.children[0].props.onMouseLeave();
  view = render();
  assert.equal(acesas(view), 4, "ao sair, fica a nota clicada");
  assert.equal(botao(view, 4).props["aria-pressed"], true);
  assert.equal(campo(view).props.value, 4);
});

test("modo controlado só avisa a escolha e não guarda estado próprio", () => {
  const escolhas = [];
  const render = carregar({ valor: 2, onChange: (n) => escolhas.push(n) });
  let view = render();
  assert.equal(acesas(view), 2);
  assert.equal(campo(view), undefined, "sem name não cria campo de formulário");
  botao(view, 5).props.onClick();
  view = render();
  assert.deepEqual(escolhas, [5]);
  assert.equal(acesas(view), 2, "quem manda é o valor recebido");
});
