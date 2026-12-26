import type { CategoriaFeed, ItemFeed } from "@/types/feed";
import type { StatusItem } from "@/types/item-doacao";

// Um só vocabulário de status para Explorar, Meus anúncios, Solicitações e administração.
export const STATUS_ANUNCIO: Record<StatusItem, { nome: string; classe: string; ponto: string }> = {
  DISPONIVEL: { nome: "Disponível", classe: "bg-emerald-50 text-emerald-800 ring-emerald-200", ponto: "bg-emerald-500" },
  RESERVADO: { nome: "Reservado", classe: "bg-amber-50 text-amber-800 ring-amber-200", ponto: "bg-amber-500" },
  AGUARDANDO_CONFIRMACAO: { nome: "Aguardando confirmação", classe: "bg-sky-50 text-sky-800 ring-sky-200", ponto: "bg-sky-500" },
  DOADO: { nome: "Doado", classe: "bg-slate-100 text-slate-700 ring-slate-200", ponto: "bg-slate-500" },
  CANCELADO: { nome: "Cancelado", classe: "bg-red-50 text-red-700 ring-red-200", ponto: "bg-red-500" },
};

export type DoadorAnuncio = {
  _id: string;
  nome: string;
  cidade?: string;
  uf?: string;
  foto_perfil?: string | null;
  media_avaliacoes?: number;
  total_avaliacoes?: number;
  total_doacoes?: number;
  data_cadastro?: string;
};

export type DetalheAnuncio = Omit<ItemFeed, "categoria_id"> & {
  categoria_id: { _id: string; nome: string; descricao?: string; icone?: string | null } | null;
  descricao: string;
  bairro?: string | null;
  condicoes_doacao?: string | null;
  interesse_aceito_id?: string | null;
  motivo_cancelamento?: string | null;
  status: StatusItem;
  visualizacoes: number;
  total_interesses: number;
  data_cadastro?: string;
  usuario_id: DoadorAnuncio;
};

/** Junta o parâmetro `anuncio` aos demais da tela, para abrir ou fechar o modal sem perder filtros. */
export function urlComAnuncio(caminho: string, params: Record<string, string | undefined>, anuncio?: string) {
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params)) if (valor && chave !== "anuncio") busca.set(chave, valor);
  if (anuncio) busca.set("anuncio", anuncio);
  const texto = busca.toString();
  return texto ? `${caminho}?${texto}` : caminho;
}

/** Resumos aninhados (solicitações, denúncias) trazem `categoria` com `id`; o card usa `categoria_id` com `_id`. */
export function categoriaDoResumo(item: { categoria_id?: CategoriaFeed | null; categoria?: { id: string; nome: string; icone?: string | null } | null }): CategoriaFeed | null {
  if (item.categoria_id) return item.categoria_id;
  return item.categoria ? { _id: item.categoria.id, nome: item.categoria.nome, icone: item.categoria.icone } : null;
}

export function fotosOrdenadas<T extends { ordem: number }>(fotos: T[]) {
  return [...fotos].sort((a, b) => a.ordem - b.ordem);
}
