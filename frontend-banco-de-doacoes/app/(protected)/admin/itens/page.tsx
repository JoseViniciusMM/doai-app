import { unstable_rethrow } from "next/navigation";
import { Package, Users } from "lucide-react";
import { fetchApiAutenticado } from "@/lib/auth-server";
import { AdminCardHeader } from "@/components/admin/admin-card-header";
import { ModeracaoAnuncio } from "@/components/admin/admin-item-card";
import { DetalheDoacao } from "@/components/doacoes/detalhe-doacao";
import { FeedRetry } from "@/components/feed/feed-retry";
import { DonationCard } from "@/components/home/donation-card";
import { AvatarUsuario } from "@/components/shared/avatar-usuario";
import { BarraFiltros } from "@/components/shared/barra-filtros";
import { PaginacaoLinks } from "@/components/shared/paginacao-links";
import { fotosOrdenadas, urlComAnuncio } from "@/lib/anuncio";
import { ID_DOACAO } from "@/lib/doacao-validation";
import { fotoFeed } from "@/lib/feed";
import { lerPagina } from "@/lib/paginacao";
import { plural } from "@/lib/utils";
import { filtrosItens, filtrosValidos } from "@/lib/admin-filtros";
import type { Paginado } from "@/types/api";
import type { AdminItem } from "./actions";

const CAMINHO = "/admin/itens";
const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });

export default async function AdminItensPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const page = lerPagina(query.pagina);
  const anuncio = typeof query.anuncio === "string" && ID_DOACAO.test(query.anuncio) ? query.anuncio : undefined;

  // Rota admin: o filtro oferece também as categorias inativas.
  // shortcut: só a primeira página (100 categorias); paginar se o catálogo passar disso.
  const categorias = await fetchApiAutenticado<Paginado<{ _id: string; nome: string }>>("admin/categorias", {
    params: { page: 1, limite: 100 },
    signal: AbortSignal.timeout(10000),
  }).then((resultado) => resultado.docs).catch((erro) => { unstable_rethrow(erro); return []; });
  const campos = filtrosItens(categorias);
  // Só repassa filtros conhecidos; o resto da URL é ignorado.
  const filtros = filtrosValidos(campos, query);
  const naUrl = { ...filtros, pagina: page > 1 ? String(page) : undefined };

  let lista: Paginado<AdminItem> | null = null;
  try {
    lista = await fetchApiAutenticado<Paginado<AdminItem>>("admin/itens", {
      params: { page, limit: 18, ...filtros },
      signal: AbortSignal.timeout(10000),
    });
  } catch (erro) {
    unstable_rethrow(erro);
  }
  const emailDoDono = (id: string) => lista?.docs.find((item) => item._id === id)?.usuario_id?.email;

  return (
    <div className="flex min-h-full flex-1 flex-col gap-5">
      <AdminCardHeader titulo="Anúncios" icone={Package} descricao="Todos os anúncios, em qualquer situação. Abra um para vê-lo como o público vê e, se preciso, cancelar com justificativa.">
        {lista && plural(lista.totalDocs, "anúncio encontrado", "anúncios encontrados")}
      </AdminCardHeader>
      <BarraFiltros campos={campos} recarregarServidor id="filtros-itens" />

      {!lista ? (
        <section role="alert" className="rounded-2xl border bg-white p-6">
          <p>Não foi possível carregar os anúncios.</p>
          <FeedRetry />
        </section>
      ) : lista.docs.length === 0 ? (
        <p className="rounded-2xl border bg-white p-6 text-muted-foreground">Nenhum anúncio encontrado.</p>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {lista.docs.map((item) => (
              <DonationCard
                key={item._id}
                item={item}
                src={fotoFeed({ fotos: fotosOrdenadas(item.fotos ?? []) })}
                href={urlComAnuncio(CAMINHO, naUrl, item._id)}
                selecionado={item._id === anuncio}
                status={item.status}
                rodape={
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <AvatarUsuario nome={item.usuario_id?.nome ?? "?"} foto={item.usuario_id?.foto_perfil} className="size-7 text-xs" />
                      <span className="truncate">{item.usuario_id?.nome ?? "Doador não encontrado"}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500" title={`Publicado em ${data.format(new Date(item.data_cadastro))}`}>
                      <Users className="size-3.5" aria-hidden="true" />{item.total_interesses}
                      <span className="sr-only">{plural(item.total_interesses, "interessado", "interessados")}</span>
                    </span>
                  </div>
                }
              />
            ))}
          </div>
          <PaginacaoLinks
            pagina={page}
            totalPaginas={Math.max(1, lista.totalPages)}
            caminho={CAMINHO}
            parametro="pagina"
            rotulo="Paginação dos anúncios"
            extras={filtros}
          />
        </>
      )}

      {anuncio && (
        <DetalheDoacao
          id={anuncio}
          modo="admin"
          fecharHref={urlComAnuncio(CAMINHO, naUrl)}
          acoes={(item) => (
            <ModeracaoAnuncio
              item={{ _id: item._id, status: item.status, motivo_cancelamento: item.motivo_cancelamento }}
              email={emailDoDono(item._id)}
            />
          )}
        />
      )}
    </div>
  );
}
