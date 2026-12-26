import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarDays, ChevronRight, Eye, HandHeart, MapPin, Package, Star, Users } from "lucide-react";
import { CarrosselFotos } from "@/components/doacoes/carrossel-fotos";
import { AvatarUsuario } from "@/components/shared/avatar-usuario";
import { IconeCategoria } from "@/lib/categoria-icones";
import { STATUS_ANUNCIO, type DetalheAnuncio } from "@/lib/anuncio";
import { cn } from "@/lib/utils";
import { CONDICOES } from "@/types/feed";

const mesAno = (data?: string) => data ? new Date(data).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) : null;
const dataCurta = (data?: string) => data ? new Date(data).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : null;

/**
 * Corpo do anúncio aberto, igual em todas as telas. Cada tela muda só `acoes`
 * (interesse, gestão do dono, solicitação ou moderação) e `rodape`.
 */
export function CorpoAnuncio({ item, fotos, acoes, rodape }: {
  item: DetalheAnuncio;
  fotos: { id: string; src?: string }[];
  acoes?: ReactNode;
  rodape?: ReactNode;
}) {
  const status = STATUS_ANUNCIO[item.status];
  const doador = item.usuario_id;
  const local = [item.bairro, item.cidade, item.uf].filter(Boolean).join(" · ") || "Localização não informada";
  const desde = mesAno(doador?.data_cadastro);
  const publicado = dataCurta(item.data_cadastro);
  const media = (doador?.media_avaliacoes ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    // No celular é uma coluna só (fotos, título, descrição, detalhes, doador, ações). No desktop,
    // detalhes e doador ficam sob as fotos para a coluna da esquerda não sobrar vazia.
    // As colunas usam `contents` no celular para a ordem valer sem duplicar o conteúdo.
    <article className="flex flex-col gap-6 pb-8 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-0 lg:pb-0">
      <div className="contents lg:flex lg:flex-col lg:gap-4 lg:bg-slate-50 lg:p-8">
        <div className="order-1 bg-slate-50 p-4 sm:p-6 lg:bg-transparent lg:p-0">
          <CarrosselFotos fotos={fotos} titulo={item.titulo} />
        </div>
        <dl className="order-4 grid gap-3 px-5 sm:grid-cols-2 sm:px-8 lg:px-0">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><Package className="size-3.5" aria-hidden="true" />Condição</dt>
            <dd className="mt-1 font-semibold text-slate-900">{CONDICOES[item.condicao_item] ?? "Não informada"}</dd>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><MapPin className="size-3.5" aria-hidden="true" />Retirada</dt>
            <dd className="mt-1 font-semibold text-slate-900">{[item.cidade, item.uf].filter(Boolean).join(" / ") || "A combinar"}</dd>
          </div>
          {item.condicoes_doacao && (
            <div className="rounded-2xl bg-amber-50 p-4 sm:col-span-2">
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900"><HandHeart className="size-3.5" aria-hidden="true" />Condições da doação</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words text-amber-950">{item.condicoes_doacao}</dd>
            </div>
          )}
        </dl>

        {doador?._id && (
          <Link
            href={`/usuarios/${doador._id}`}
            className="group order-5 mx-5 flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition sm:mx-8 lg:mx-0 hover:border-blue-200 hover:bg-sky-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
          >
            <AvatarUsuario nome={doador.nome} foto={doador.foto_perfil} className="size-14 text-lg ring-2 ring-white" />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Doador</span>
              <span className="block truncate text-lg font-bold text-slate-950 group-hover:text-blue-800">{doador.nome}</span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {doador.total_avaliacoes ? `${media} (${doador.total_avaliacoes})` : "Sem avaliações"}
                </span>
                {doador.total_doacoes ? <span>{doador.total_doacoes} {doador.total_doacoes === 1 ? "doação" : "doações"}</span> : null}
                {desde && <span>Membro desde {desde}</span>}
              </span>
            </span>
            <span className="hidden items-center gap-1 text-sm font-semibold text-blue-800 sm:inline-flex">
              Ver perfil<ChevronRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        )}
      </div>

      <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6 lg:p-8 lg:pr-20">
        <header className="order-2 space-y-3 pl-5 pr-17 sm:pl-8 sm:pr-20 lg:p-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-blue-900">
              <IconeCategoria icone={item.categoria_id?.icone} className="size-3.5" />
              {item.categoria_id?.nome || "Doação"}
            </span>
            {status && (
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1", status.classe)}>
                <span aria-hidden="true" className={cn("size-1.5 rounded-full", status.ponto)} />
                {status.nome}
              </span>
            )}
          </div>
          <h2 className="break-words text-2xl font-bold leading-tight text-slate-950 sm:text-3xl">{item.titulo}</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-500">
            <li className="flex items-center gap-1.5"><MapPin className="size-4 text-blue-800" aria-hidden="true" />{local}</li>
            {publicado && <li className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden="true" />Publicado em {publicado}</li>}
            <li className="flex items-center gap-1.5"><Eye className="size-4" aria-hidden="true" />{item.visualizacoes ?? 0} {item.visualizacoes === 1 ? "visualização" : "visualizações"}</li>
            <li className="flex items-center gap-1.5"><Users className="size-4" aria-hidden="true" />{item.total_interesses ?? 0} {item.total_interesses === 1 ? "interessado" : "interessados"}</li>
          </ul>
        </header>

        <p className="order-3 whitespace-pre-wrap break-words px-5 leading-relaxed text-slate-700 sm:px-8 lg:px-0">{item.descricao}</p>

        {acoes && <div className="order-6 space-y-4 px-5 sm:px-8 lg:px-0">{acoes}</div>}
        {rodape && <div className="order-7 mx-5 flex flex-wrap items-start gap-3 border-t border-slate-100 pt-5 sm:mx-8 lg:mx-0">{rodape}</div>}
      </div>
    </article>
  );
}
