import { beforeEach, expect, test } from "@jest/globals";
import { limparVisualizacoesRecentes, registrarVisualizacao } from "../../utils/helpers/visualizacoesRecentes.js";

beforeEach(() => limparVisualizacoesRecentes());

test("mesma chave só conta de novo depois de 30 minutos", () => {
  const inicio = 1_000_000;
  expect(registrarVisualizacao("i1|u:a", inicio)).toBe(true);
  expect(registrarVisualizacao("i1|u:a", inicio + 29 * 60 * 1000)).toBe(false);
  expect(registrarVisualizacao("i1|u:b", inicio)).toBe(true);
  expect(registrarVisualizacao("i1|u:a", inicio + 30 * 60 * 1000)).toBe(true);
});
