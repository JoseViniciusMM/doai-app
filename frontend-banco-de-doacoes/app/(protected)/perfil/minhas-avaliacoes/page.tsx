import { Star } from "lucide-react";
import { fetchApiAutenticado, getUsuarioLogado } from "@/lib/auth-server";
import type { Paginado } from "@/types/api";
import type { Avaliacao } from "@/types/avaliacao";
import { AvaliacaoCard } from "@/components/perfil/avaliacao-card";
import { PaginacaoLinks } from "@/components/shared/paginacao-links";
import { tempoDesde } from "@/lib/avaliacao";
import { lerPagina } from "@/lib/paginacao";

const LIMITE = 5;
const CAMINHO = "/perfil/minhas-avaliacoes";

type Query = {
  feitas?: string | string[];
  recebidas?: string | string[];
};
type Filtro = { avaliador_id: string } | { avaliado_id: string };

// A API já restringe a conta comum às próprias avaliações; o filtro separa as duas colunas.
async function buscarPagina(page: number, filtro: Filtro): Promise<Paginado<Avaliacao>> {
  return fetchApiAutenticado<Paginado<Avaliacao>>("avaliacoes", {
    params: { ...filtro, page, limite: LIMITE },
    signal: AbortSignal.timeout(10000),
  });
}

// Página além do fim volta para a última existente.
async function buscarColuna(solicitada: number, filtro: Filtro) {
  const inicial = await buscarPagina(solicitada, filtro);
  const page = Math.min(solicitada, Math.max(1, inicial.totalPages));
  return page === solicitada ? inicial : buscarPagina(page, filtro);
}

function cardProps(avaliacao: Avaliacao, usuarioId: string) {
  const feitaPorMim = avaliacao.avaliador_id._id === usuarioId;
  // Em "Feitas" aparece quem eu avaliei; em "Recebidas", quem me avaliou.
  const outra = feitaPorMim ? avaliacao.avaliado_id : avaliacao.avaliador_id;
  return {
    id: avaliacao._id,
    autor: outra.nome,
    estrelas: avaliacao.nota,
    tempo: tempoDesde(avaliacao.data_avaliacao),
    texto: avaliacao.comentario,
    item: avaliacao.item_id.titulo,
    feitaPorMim,
    pessoa: { id: outra._id, nome: outra.nome, foto: outra.foto_perfil },
    itemId: avaliacao.item_id._id,
  };
}

function Coluna({ id, titulo, descricao, vazio, lista, usuarioId, parametro, extras }: {
  id: string;
  titulo: string;
  descricao: string;
  vazio: string;
  lista: Paginado<Avaliacao>;
  usuarioId: string;
  /** Página desta coluna na URL; a da outra coluna segue em `extras`. */
  parametro: "feitas" | "recebidas";
  extras: Record<string, string>;
}) {
  const inicio = (lista.page - 1) * LIMITE + 1;
  return (
    <section aria-labelledby={id} className="min-w-0 space-y-4">
      <header className="flex items-baseline justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h2 id={id} className="text-lg font-semibold text-slate-950">{titulo}</h2>
          <p className="text-sm text-slate-500">{descricao}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-sm font-semibold tabular-nums text-slate-700">{lista.totalDocs}</span>
      </header>
      {lista.docs.length === 0
        ? <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">{lista.totalDocs === 0 ? vazio : "Nenhuma avaliação nesta página."}</p>
        : <div className="flex flex-col gap-4">{lista.docs.map((avaliacao) => <AvaliacaoCard key={avaliacao._id} {...cardProps(avaliacao, usuarioId)} />)}</div>}
      {lista.totalDocs > 0 && (
        <div className="flex flex-col items-center gap-3 pt-2">
          <p className="text-sm text-slate-500">
            Mostrando {inicio}–{inicio + lista.docs.length - 1} de {lista.totalDocs}
          </p>
          <PaginacaoLinks
            pagina={lista.page}
            totalPaginas={lista.totalPages}
            caminho={CAMINHO}
            parametro={parametro}
            extras={extras}
            rotulo={`Paginação das avaliações ${parametro === "feitas" ? "feitas por mim" : "recebidas"}`}
          />
        </div>
      )}
    </section>
  );
}

export default async function MinhasAvaliacoes({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams;
  const usuario = await getUsuarioLogado();
  const media = usuario.media_avaliacoes.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const [feitas, recebidas] = await Promise.all([
    buscarColuna(lerPagina(query.feitas), { avaliador_id: usuario._id }),
    buscarColuna(lerPagina(query.recebidas), { avaliado_id: usuario._id }),
  ]);

  return (
    <div className="w-full">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Minhas avaliações</h1>
          <p className="mt-1 text-slate-500">O que você disse sobre as doações e o que disseram sobre você.</p>
        </div>
        <p className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
          <Star className="size-5 fill-amber-400 text-amber-400" aria-hidden="true" />
          <span className="text-2xl font-bold tabular-nums text-slate-950">{media}</span>
          <span className="text-sm text-slate-500">média de {usuario.total_avaliacoes} {usuario.total_avaliacoes === 1 ? "avaliação recebida" : "avaliações recebidas"}</span>
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-8">
        <Coluna
          id="avaliacoes-feitas"
          titulo="Feitas por mim"
          descricao="Quem você avaliou depois de doar ou receber."
          vazio="Você ainda não avaliou nenhuma doação."
          lista={feitas}
          usuarioId={usuario._id}
          parametro="feitas"
          extras={{ recebidas: String(recebidas.page) }}
        />
        <Coluna
          id="avaliacoes-recebidas"
          titulo="Recebidas"
          descricao="O que disseram sobre você nas doações."
          vazio="Você ainda não recebeu avaliações."
          lista={recebidas}
          usuarioId={usuario._id}
          parametro="recebidas"
          extras={{ feitas: String(feitas.page) }}
        />
      </div>
    </div>
  );
}
