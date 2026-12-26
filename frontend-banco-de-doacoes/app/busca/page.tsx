import type { Metadata } from "next";
import { buscarUsuarioLogado } from "@/components/layout/account-navigation";
import { PublicSiteShell } from "@/components/home/public-site-shell";
import { SearchPageContent } from "@/components/home/search-page-content";
import { aplicarLocalizacaoPadrao, lerFiltros, listarCategoriasFeed, listarFeed } from "@/lib/feed";
import { ID_DOACAO } from "@/lib/doacao-validation";
import { DetalheDoacao } from "@/components/doacoes/detalhe-doacao";
import { urlBuscas } from "@/components/home/search-utils";

export const metadata: Metadata = { title: "Buscar doações | Doaí", description: "Busque doações por item, categoria, condição e localização." };

export default async function BuscarDoacoes({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const usuario = await buscarUsuarioLogado();
  const padrao = usuario && usuario !== "indisponivel"
    ? { uf: usuario.uf, cidade: usuario.cidade }
    : null;
  const { filtros, localizacaoLimpa, temLocalizacaoPadrao } = aplicarLocalizacaoPadrao(
    lerFiltros(query),
    query,
    padrao,
  );
  const anuncio = typeof query.anuncio === "string" && ID_DOACAO.test(query.anuncio) ? query.anuncio : undefined;
  const [itens, categorias] = await Promise.allSettled([listarFeed(filtros), listarCategoriasFeed()]);
  const resultado = itens.status === "fulfilled" ? itens.value : null;

  return (
    <PublicSiteShell
      exploreSidebar
      abrirDoacao={query.doar === "1"}
      categorias={categorias.status === "fulfilled" ? categorias.value : []}
    >
      <SearchPageContent
        filtros={filtros}
        resultado={resultado}
        categorias={categorias.status === "fulfilled" ? categorias.value : []}
        erroCategorias={categorias.status === "rejected"}
        anuncio={anuncio}
        painel={anuncio && <DetalheDoacao key={anuncio} id={anuncio} fecharHref={urlBuscas(filtros, filtros.page, undefined, localizacaoLimpa)} />}
        localizacaoLimpa={localizacaoLimpa}
        limparHref={temLocalizacaoPadrao ? "/busca?uf=" : "/busca"}
      />
    </PublicSiteShell>
  );
}
