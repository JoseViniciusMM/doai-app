import { redirect } from "next/navigation";
import { fetchApiAutenticado, getUsuarioLogado } from "@/lib/auth-server";
import { lerPagina } from "@/lib/paginacao";
import { urlComAnuncio } from "@/lib/anuncio";
import { ID_DOACAO } from "@/lib/doacao-validation";
import { listarCategoriasFeed } from "@/lib/feed";
import { MeusAnunciosLista } from "@/components/perfil/meus-anuncios-lista";
import { DetalheDoacao } from "@/components/doacoes/detalhe-doacao";
import { GerenciarAnuncio } from "@/components/perfil/gerenciar-anuncio";
import type { Paginado } from "@/types/api";
import type { CategoriaFeed } from "@/types/feed";
import { STATUS_ITENS, type MeuAnuncio } from "@/types/item-doacao";

const CAMINHO = "/perfil/meus-anuncios";

export default async function MeusAnuncios({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[]; status?: string | string[]; anuncio?: string | string[] }>;
}) {
  const query = await searchParams;
  const usuario = await getUsuarioLogado();
  const status = STATUS_ITENS.find((valor) => valor === query.status);
  const params = new URLSearchParams({ page: String(lerPagina(query.page)), limit: "6" });
  if (status) params.set("status", status);
  const pagina = await fetchApiAutenticado<Paginado<MeuAnuncio>>(`usuario/${encodeURIComponent(usuario._id)}/itens?${params}`);
  if (pagina.page > pagina.totalPages) {
    params.set("page", String(pagina.totalPages));
    params.delete("limit");
    redirect(`${CAMINHO}?${params}`);
  }
  const ativo = usuario.situacao === "ATIVO";
  const filtros = { page: pagina.page > 1 ? String(pagina.page) : undefined, status };
  const anuncio = typeof query.anuncio === "string" && ID_DOACAO.test(query.anuncio) ? query.anuncio : undefined;
  // Sem categorias a edição ainda abre: o select mostra a categoria atual do anúncio.
  const categorias: CategoriaFeed[] = anuncio ? await listarCategoriasFeed().catch(() => []) : [];

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Meus anúncios</h1>
        <p className="mt-1 text-slate-500">Abra um anúncio para editar, ver interessados e acompanhar a entrega.</p>
      </div>
      <MeusAnunciosLista
        pagina={pagina}
        status={status}
        anuncio={anuncio}
      />
      {anuncio && (
        <DetalheDoacao
          key={anuncio}
          id={anuncio}
          modo="dono"
          fecharHref={urlComAnuncio(CAMINHO, filtros)}
          gerenciar={(item, fotos, avaliacao) => <GerenciarAnuncio item={item} fotos={fotos} ativo={ativo} categorias={categorias} avaliacao={avaliacao} />}
        />
      )}
    </div>
  );
}
