import type { CampoFiltro, OpcaoFiltro } from "@/components/shared/barra-filtros";
import { UFS } from "@/lib/feed";
import { STATUS_ITEM } from "@/lib/status-item";
import { CONDICOES } from "@/types/feed";

const opcoes = (rotulos: Record<string, string>): OpcaoFiltro[] =>
  Object.entries(rotulos).map(([valor, nome]) => ({ valor, nome }));

// Campos de cada lista do admin. Os nomes são os parâmetros que a API aceita.
export const FILTROS_USUARIOS: readonly CampoFiltro[] = [
  { tipo: "texto", nome: "nome", rotulo: "Nome", placeholder: "Parte do nome" },
  { tipo: "texto", nome: "email", rotulo: "E-mail", placeholder: "Parte do e-mail", maxLength: 254 },
  { tipo: "select", nome: "situacao", rotulo: "Situação", todos: "Todas", opcoes: opcoes({ ATIVO: "Ativo", SUSPENSO: "Suspenso", INATIVO: "Inativo" }) },
  { tipo: "select", nome: "perfil", rotulo: "Perfil", opcoes: opcoes({ USUARIO: "Usuário", ADMINISTRADOR: "Administrador" }) },
];

// Rótulos das denúncias: os mesmos no filtro e nos cards.
export const STATUS_DENUNCIA: Record<string, string> = { EM_ANALISE: "Em análise", PROCEDENTE: "Procedente", IMPROCEDENTE: "Improcedente" };
export const MOTIVOS_DENUNCIA: Record<string, string> = {
  CONTEUDO_INAPROPRIADO: "Conteúdo inapropriado", ITEM_PROIBIDO: "Item proibido", FRAUDE: "Fraude", ASSEDIO: "Assédio", SPAM: "Spam", OUTRO: "Outro",
};

export const FILTROS_DENUNCIAS: readonly CampoFiltro[] = [
  { tipo: "select", nome: "status", rotulo: "Status", opcoes: opcoes(STATUS_DENUNCIA) },
  { tipo: "select", nome: "tipo_alvo", rotulo: "Alvo", opcoes: opcoes({ ITEM: "Anúncio", USUARIO: "Usuário" }) },
  { tipo: "select", nome: "motivo", rotulo: "Motivo", opcoes: opcoes(MOTIVOS_DENUNCIA) },
];

// Nomes das ações administrativas: os mesmos no filtro e na linha do tempo.
export const ACOES_AUDITORIA: Record<string, string> = {
  BLOQUEIO_USUARIO: "Suspensão de usuário", DESBLOQUEIO_USUARIO: "Reativação de usuário", INATIVACAO_USUARIO: "Inativação de usuário",
  ALTERACAO_ACESSO_USUARIO: "Mudança de perfil de acesso", CANCELAMENTO_ITEM: "Cancelamento de anúncio", RESOLUCAO_DENUNCIA: "Resolução de denúncia",
};

export const FILTROS_AUDITORIA: readonly CampoFiltro[] = [
  { tipo: "select", nome: "tipo_acao", rotulo: "Ação", todos: "Todas", opcoes: opcoes(ACOES_AUDITORIA) },
  { tipo: "select", nome: "tipo_alvo", rotulo: "Alvo", opcoes: opcoes({ USUARIO: "Usuário", ITEM: "Anúncio", DENUNCIA: "Denúncia" }) },
];

export const FILTROS_ITENS: readonly CampoFiltro[] = [
  { tipo: "texto", nome: "busca", rotulo: "Buscar", placeholder: "Título ou descrição" },
  { tipo: "select", nome: "status", rotulo: "Situação", todos: "Todas", opcoes: Object.entries(STATUS_ITEM).map(([valor, { nome }]) => ({ valor, nome })) },
  { tipo: "select", nome: "condicao_item", rotulo: "Condição", todos: "Todas", opcoes: opcoes(CONDICOES) },
  { tipo: "select", nome: "uf", rotulo: "UF", todos: "Todas", opcoes: UFS.map((uf) => ({ valor: uf, nome: uf })) },
  { tipo: "texto", nome: "cidade", rotulo: "Cidade", placeholder: "Nome da cidade", maxLength: 80 },
];

/** Anúncios também filtram por categoria; as opções vêm do banco, por isso a lista é montada na página. */
export function filtrosItens(categorias: readonly { _id: string; nome: string }[]): CampoFiltro[] {
  const categoria: CampoFiltro = { tipo: "select", nome: "categoria_id", rotulo: "Categoria", todos: "Todas", opcoes: categorias.map(({ _id, nome }) => ({ valor: _id, nome })) };
  return [FILTROS_ITENS[0], categoria, ...FILTROS_ITENS.slice(1)];
}

/** Mantém só filtros conhecidos e válidos: opção existente no select, texto aparado e cortado. */
export function filtrosValidos(campos: readonly CampoFiltro[], valores: Record<string, unknown>): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const campo of campos) {
    const valor = typeof valores[campo.nome] === "string" ? (valores[campo.nome] as string).trim() : "";
    if (!valor) continue;
    if (campo.tipo === "select" && !campo.opcoes.some((opcao) => opcao.valor === valor)) continue;
    if (campo.tipo === "data" && !/^\d{4}-\d{2}-\d{2}$/.test(valor)) continue;
    resultado[campo.nome] = campo.tipo === "texto" ? valor.slice(0, campo.maxLength ?? 100) : valor;
  }
  return resultado;
}