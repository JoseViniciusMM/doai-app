import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CalendarDays, Gift, HeartHandshake, MapPin, Package, Star, UserRoundPen } from "lucide-react";
import { ErroApi, fetchApi } from "@/lib/api";
import { fotoFeed } from "@/lib/feed";
import { ID_DOACAO } from "@/lib/doacao-validation";
import { lerPagina } from "@/lib/paginacao";
import { urlComAnuncio } from "@/lib/anuncio";
import { tempoDesde } from "@/lib/avaliacao";
import { PublicSiteShell } from "@/components/home/public-site-shell";
import { DonationCard } from "@/components/home/donation-card";
import { DetalheDoacao } from "@/components/doacoes/detalhe-doacao";
import { AvaliacaoCard } from "@/components/perfil/avaliacao-card";
import { AvatarUsuario } from "@/components/shared/avatar-usuario";
import { PaginacaoLinks } from "@/components/shared/paginacao-links";
import { FeedRetry } from "@/components/feed/feed-retry";
import { buscarUsuarioLogado } from "@/components/layout/account-navigation";
import type { Paginado } from "@/types/api";
import type { Avaliacao } from "@/types/avaliacao";
import type { ItemFeed } from "@/types/feed";
import type { StatusItem } from "@/types/item-doacao";

type Query = Record<string, string | string[] | undefined>;
// A rota pública não manda token: o dono vê o próprio perfil exatamente como os outros veem.
type PerfilPublico = {
  id: string; nome: string; foto?: string | null; bio?: string | null; cidade?: string | null; uf?: string | null;
  media_avaliacoes: number; total_avaliacoes: number; total_doacoes: number; data_cadastro?: string;
};
type ItemPerfil = ItemFeed & { status: StatusItem };

const POR_PAGINA = 8;

const buscarPerfil = cache(async (id: string) => {
  try {
    return await fetchApi<PerfilPublico>(`usuario/${id}`, { signal: AbortSignal.timeout(10000) });
  } catch (erro) {
    if (erro instanceof ErroApi && [400, 404].includes(erro.status)) notFound();
    throw erro;
  }
});

function listarItens(id: string, status: StatusItem, page: number) {
  return fetchApi<Paginado<ItemPerfil>>(`usuario/${id}/itens`, { params: { status, page, limit: POR_PAGINA }, signal: AbortSignal.timeout(10000) });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!ID_DOACAO.test(id)) return { title: "Perfil | Doaí" };
  const perfil = await buscarPerfil(id).catch(() => null);
  return perfil ? { title: `${perfil.nome} | Doaí`, description: `Doações e avaliações de ${perfil.nome} no Doaí.` } : { title: "Perfil | Doaí" };
}

function Indicador({ icone: Icone, valor, rotulo }: { icone: typeof Star; valor: string; rotulo: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-slate-200">
      <span className="grid size-10 place-items-center rounded-xl bg-sky-50 text-blue-800"><Icone className="size-5" aria-hidden="true" /></span>
      <span>
        <span className="block text-xl font-bold leading-tight text-slate-950">{valor}</span>
        <span className="block text-xs font-medium text-slate-500">{rotulo}</span>
      </span>
    </div>
  );
}

function SecaoItens({ titulo, descricao, vazio, lista, perfilId, parametro, query, selecionado }: {
  titulo: string; descricao: string; vazio: string;
  lista: Paginado<ItemPerfil> | null; perfilId: string; parametro: string;
  query: Record<string, string | undefined>; selecionado?: string;
}) {
  const caminho = `/usuarios/${perfilId}`;
  return (
    <section aria-labelledby={`secao-${parametro}`} className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={`secao-${parametro}`} className="text-xl font-bold text-slate-950">{titulo}</h2>
          <p className="text-sm text-slate-500">{descricao}</p>
        </div>
        {lista && lista.totalDocs > 0 && <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600">{lista.totalDocs}</span>}
      </div>
      {!lista ? (
        <div role="alert" className="rounded-3xl border border-red-200 bg-white p-6"><p>Não foi possível carregar esta lista.</p><FeedRetry /></div>
      ) : lista.docs.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">{vazio}</p>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {lista.docs.map(item => (
              <DonationCard
                key={item._id}
                item={item}
                src={fotoFeed(item)}
                status={item.status === "DISPONIVEL" ? undefined : item.status}
                href={urlComAnuncio(caminho, query, item._id)}
                selecionado={item._id === selecionado}
              />
            ))}
          </div>
          <PaginacaoLinks
            pagina={lista.page}
            totalPaginas={lista.totalPages}
            caminho={caminho}
            parametro={parametro}
            rotulo={`Paginação de ${titulo.toLowerCase()}`}
            extras={Object.fromEntries(Object.entries(query).filter((par): par is [string, string] => !!par[1] && par[0] !== parametro))}
          />
        </>
      )}
    </section>
  );
}

export default async function PerfilPublicoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!ID_DOACAO.test(id)) notFound();
  const valor = (chave: string) => (typeof query[chave] === "string" ? query[chave] : undefined);
  const paginas = { disponiveis: lerPagina(valor("disponiveis")), doadas: lerPagina(valor("doadas")) };
  const pedido = valor("anuncio");
  const anuncio = pedido && ID_DOACAO.test(pedido) ? pedido : undefined;

  const [perfil, sessao] = await Promise.all([buscarPerfil(id), buscarUsuarioLogado()]);
  const [disponiveis, doadas, avaliacoes] = await Promise.allSettled([
    listarItens(id, "DISPONIVEL", paginas.disponiveis),
    listarItens(id, "DOADO", paginas.doadas),
    fetchApi<Paginado<Avaliacao>>(`usuario/${id}/avaliacoes`, { signal: AbortSignal.timeout(10000) }),
  ]);
  const ehEu = !!sessao && sessao !== "indisponivel" && sessao._id === id;
  const queryTela = { disponiveis: valor("disponiveis"), doadas: valor("doadas") };
  const caminho = `/usuarios/${id}`;
  const local = [perfil.cidade, perfil.uf].filter(Boolean).join(" - ");
  const desde = perfil.data_cadastro ? new Date(perfil.data_cadastro).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) : null;
  const media = (perfil.media_avaliacoes ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const recebidas = avaliacoes.status === "fulfilled" ? avaliacoes.value : null;
  const primeiroNome = perfil.nome.split(" ")[0];

  return (
    <PublicSiteShell>
      <div className="mx-auto w-full max-w-7xl space-y-12">
        <section className="relative overflow-hidden rounded-[32px] border border-slate-200 bg-gradient-to-br from-sky-50 via-white to-amber-50/60 p-6 sm:p-10">
          <div className="flex flex-col gap-8 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <AvatarUsuario nome={perfil.nome} foto={perfil.foto} className="size-28 text-3xl shadow-lg shadow-slate-900/10 ring-4 ring-white sm:size-32" />
              <div className="min-w-0 space-y-3">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-blue-800">Perfil público</p>
                  <h1 className="break-words text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{perfil.nome}</h1>
                </div>
                <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
                  {local && <li className="flex items-center gap-1.5"><MapPin className="size-4 text-blue-800" aria-hidden="true" />{local}</li>}
                  {desde && <li className="flex items-center gap-1.5"><CalendarDays className="size-4 text-blue-800" aria-hidden="true" />No Doaí desde {desde}</li>}
                </ul>
                {perfil.bio
                  ? <p className="max-w-2xl whitespace-pre-line break-words leading-relaxed text-slate-700">{perfil.bio}</p>
                  : ehEu && <p className="text-sm text-slate-500">Você ainda não escreveu uma apresentação. Ela aparece aqui para quem visita seu perfil.</p>}
                {ehEu && (
                  <Link href="/perfil/editar" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-blue-800 bg-white px-4 text-sm font-semibold text-blue-800 hover:bg-sky-50">
                    <UserRoundPen className="size-4" aria-hidden="true" />Editar perfil
                  </Link>
                )}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Indicador icone={Star} valor={perfil.total_avaliacoes ? media : "—"} rotulo={perfil.total_avaliacoes ? `${perfil.total_avaliacoes} ${perfil.total_avaliacoes === 1 ? "avaliação" : "avaliações"}` : "Sem avaliações"} />
              <Indicador icone={Gift} valor={String(perfil.total_doacoes ?? 0)} rotulo={perfil.total_doacoes === 1 ? "doação concluída" : "doações concluídas"} />
              <Indicador icone={Package} valor={disponiveis.status === "fulfilled" ? String(disponiveis.value.totalDocs) : "—"} rotulo="anúncios disponíveis" />
            </div>
          </div>
        </section>

        <SecaoItens
          titulo="Anúncios disponíveis" descricao="Itens que ainda esperam alguém." vazio={ehEu ? "Você não tem anúncios disponíveis agora." : "Nenhum anúncio disponível no momento."}
          lista={disponiveis.status === "fulfilled" ? disponiveis.value : null} perfilId={id} parametro="disponiveis" query={queryTela} selecionado={anuncio}
        />

        <SecaoItens
          titulo="Histórico de doações" descricao="O que já encontrou um novo lar." vazio="Nenhuma doação concluída ainda."
          lista={doadas.status === "fulfilled" ? doadas.value : null} perfilId={id} parametro="doadas" query={queryTela} selecionado={anuncio}
        />

        <section aria-labelledby="secao-avaliacoes" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="secao-avaliacoes" className="text-xl font-bold text-slate-950">Avaliações recebidas</h2>
              <p className="text-sm text-slate-500">O que dizem as pessoas que já fizeram uma doação com {ehEu ? "você" : primeiroNome}.</p>
            </div>
            {perfil.total_avaliacoes > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-900">
                <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />{media} de 5
              </span>
            )}
          </div>
          {!recebidas ? (
            <div role="alert" className="rounded-3xl border border-red-200 bg-white p-6"><p>Não foi possível carregar as avaliações.</p><FeedRetry /></div>
          ) : recebidas.docs.length === 0 ? (
            <p className="flex items-center justify-center gap-2 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-slate-500">
              <HeartHandshake className="size-5" aria-hidden="true" />Ainda sem avaliações.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {recebidas.docs.map(avaliacao => (
                <AvaliacaoCard
                  key={avaliacao._id}
                  id={avaliacao._id}
                  autor={avaliacao.avaliador_id.nome}
                  pessoa={{ id: avaliacao.avaliador_id._id, nome: avaliacao.avaliador_id.nome, foto: avaliacao.avaliador_id.foto_perfil }}
                  estrelas={avaliacao.nota}
                  tempo={tempoDesde(avaliacao.data_avaliacao)}
                  texto={avaliacao.comentario}
                  item={avaliacao.item_id?.titulo ?? "Doação"}
                  itemId={avaliacao.item_id?._id}
                  feitaPorMim={false}
                />
              ))}
            </div>
          )}
          {recebidas && recebidas.totalDocs > recebidas.docs.length && (
            <p className="text-center text-sm text-slate-500">Mostrando as {recebidas.docs.length} avaliações mais recentes de {recebidas.totalDocs}.</p>
          )}
        </section>
      </div>
      {anuncio && <DetalheDoacao key={anuncio} id={anuncio} fecharHref={urlComAnuncio(caminho, queryTela)} />}
    </PublicSiteShell>
  );
}
