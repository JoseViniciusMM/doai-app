"use client";

import { useRouter } from "next/navigation";
import { ListFilter, Users } from "lucide-react";
import { DonationCard } from "@/components/home/donation-card";
import { PaginacaoLinks } from "@/components/shared/paginacao-links";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_ANUNCIO, fotosOrdenadas, urlComAnuncio } from "@/lib/anuncio";
import { fotoFeed } from "@/lib/feed";
import { plural } from "@/lib/utils";
import type { Paginado } from "@/types/api";
import type { MeuAnuncio, StatusItem } from "@/types/item-doacao";

const CAMINHO = "/perfil/meus-anuncios";

// Mesmo card de Explorar; o clique abre o anúncio no modal de gestão do dono (?anuncio=).
export function MeusAnunciosLista({ pagina, status, anuncio }: {
  pagina: Paginado<MeuAnuncio>;
  status?: StatusItem;
  anuncio?: string;
}) {
  const router = useRouter();
  const filtro = status ?? "TODOS";
  const { docs: anuncios, page, limit, totalPages, totalDocs } = pagina;
  const inicio = (page - 1) * limit;
  const filtros = { page: page > 1 ? String(page) : undefined, status };

  // Trocar o filtro volta para a página 1.
  function mudarFiltro(valor: string) {
    router.push(valor === "TODOS" ? CAMINHO : `${CAMINHO}?${new URLSearchParams({ status: valor })}`);
  }

  if (!totalDocs && !status) return <p className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-500">Você ainda não publicou nenhum anúncio.</p>;
  return <>
    <div className="mb-6 w-full max-w-xs space-y-2">
      <label htmlFor="filtro-status" className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <ListFilter className="size-4" aria-hidden="true" />
        Filtrar por status
      </label>
      <Select value={filtro} onValueChange={(valor) => { if (valor !== null) mudarFiltro(valor); }}>
        <SelectTrigger id="filtro-status" data-test="filtroStatusAnuncios" className="h-10 w-full rounded-xl border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-2">
            <span className={`size-2.5 shrink-0 rounded-full ${filtro === "TODOS" ? "bg-slate-400" : STATUS_ANUNCIO[filtro].ponto}`} />
            <SelectValue>{filtro === "TODOS" ? "Todos os status" : STATUS_ANUNCIO[filtro].nome}</SelectValue>
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="TODOS">
            <div className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-slate-400" />Todos os status</div>
          </SelectItem>
          {Object.entries(STATUS_ANUNCIO).map(([valor, info]) => (
            <SelectItem key={valor} value={valor}>
              <div className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${info.ponto}`} />{info.nome}</div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
    {!anuncios.length && <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-500">Nenhum anúncio neste status.</p>}
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {anuncios.map((item) => (
        <DonationCard
          key={item._id}
          item={item}
          src={fotoFeed({ fotos: fotosOrdenadas(item.fotos) })}
          href={urlComAnuncio(CAMINHO, filtros, item._id)}
          selecionado={item._id === anuncio}
          status={item.status}
          rodape={<span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden="true" />{plural(item.total_interesses, "interessado", "interessados")}</span>}
        />
      ))}
    </div>
    {anuncios.length > 0 && (
      <div className="mt-6 flex flex-col items-center gap-3 border-t border-slate-200 pt-4">
        <p className="text-sm text-slate-500">
          Mostrando {inicio + 1}–{inicio + anuncios.length} de {totalDocs} {totalDocs === 1 ? "anúncio" : "anúncios"}
        </p>
        <PaginacaoLinks
          pagina={page}
          totalPaginas={totalPages}
          caminho={CAMINHO}
          extras={filtro === "TODOS" ? {} : { status: filtro }}
          rotulo="Paginação dos anúncios"
        />
      </div>
    )}
  </>;
}
