import Link from "next/link";
import type { ReactNode } from "react";
import { CheckCircle2, Settings2 } from "lucide-react";
import { ErroApi, fetchApi } from "@/lib/api";
import { getToken, validarSessaoNativa } from "@/lib/auth-server";
import { fotoFeed } from "@/lib/feed";
import { fotosOrdenadas, type DetalheAnuncio } from "@/lib/anuncio";
import { FeedRetry } from "@/components/feed/feed-retry";
import { AnuncioModal } from "@/components/doacoes/anuncio-modal";
import { CorpoAnuncio } from "@/components/doacoes/corpo-anuncio";
import { InteresseForm } from "@/components/doacoes/interesse-form";
import { AvaliacaoDoacaoForm, CompartilharDoacao, DenunciaForm } from "@/components/doacoes/acoes-detalhes";
import type { Paginado } from "@/types/api";

export type ModoAnuncio = "publico" | "solicitacao" | "dono" | "admin";
type Sessao = { _id: string; situacao: string; perfil?: string };
export type FotoAnuncio = { id: string; src?: string };

const aviso = "rounded-2xl bg-slate-100 p-4 text-sm text-slate-700";

export function fotosDoAnuncio(item: Pick<DetalheAnuncio, "fotos">): FotoAnuncio[] {
  return fotosOrdenadas(item.fotos ?? []).map(foto => ({ id: foto._id, src: fotoFeed({ fotos: [foto] }) }));
}

async function lerSessao(): Promise<{ token?: string; usuario: Sessao | null; falhou: boolean }> {
  const token = await getToken();
  if (!token) return { usuario: null, falhou: false };
  try {
    if (!(await validarSessaoNativa(token))) return { token, usuario: null, falhou: false };
    return { token, usuario: await fetchApi<Sessao>("perfil", { token, signal: AbortSignal.timeout(10000) }), falhou: false };
  } catch (erro) {
    return { token, usuario: null, falhou: !(erro instanceof ErroApi && [401, 498].includes(erro.status)) };
  }
}

type Avaliacao =
  | { estado: "oculta" }
  | { estado: "pendente" | "feita"; avaliadoId: string; avaliadoNome: string; tipo: "DOADOR_PARA_INTERESSADO" | "INTERESSADO_PARA_DOADOR" };

/**
 * Depois da doação concluída, o doador avalia quem recebeu e quem recebeu avalia o doador,
 * cada um uma única vez. Ninguém avalia a si mesmo, e quem já avaliou vê só a confirmação.
 */
async function situacaoAvaliacao(item: DetalheAnuncio, usuario: Sessao | null, token?: string): Promise<Avaliacao> {
  if (!usuario || !token || item.status !== "DOADO" || !item.interesse_aceito_id || !item.usuario_id) return { estado: "oculta" };
  try {
    const interesse = await fetchApi<{ usuario_interessado_id: { _id: string; nome?: string } }>(`interesses/${item.interesse_aceito_id}`, { token, signal: AbortSignal.timeout(10000) });
    const receptor = interesse.usuario_interessado_id;
    const doador = usuario._id === item.usuario_id._id;
    if (!receptor?._id || receptor._id === item.usuario_id._id || (!doador && receptor._id !== usuario._id)) return { estado: "oculta" };
    const feitas = await fetchApi<Paginado<unknown>>("avaliacoes", {
      token, params: { avaliador_id: usuario._id, item_id: item._id, limite: 1 }, signal: AbortSignal.timeout(10000),
    });
    return {
      estado: feitas.totalDocs > 0 ? "feita" : "pendente",
      ...(doador
        ? { avaliadoId: receptor._id, avaliadoNome: receptor.nome ?? "quem recebeu", tipo: "DOADOR_PARA_INTERESSADO" as const }
        : { avaliadoId: item.usuario_id._id, avaliadoNome: item.usuario_id.nome ?? "o doador", tipo: "INTERESSADO_PARA_DOADOR" as const }),
    };
  } catch {
    return { estado: "oculta" };
  }
}

function BlocoAvaliacao({ itemId, avaliacao }: { itemId: string; avaliacao: Avaliacao }) {
  if (avaliacao.estado === "oculta") return null;
  if (avaliacao.estado === "pendente") return <AvaliacaoDoacaoForm itemId={itemId} avaliadoId={avaliacao.avaliadoId} avaliadoNome={avaliacao.avaliadoNome} tipo={avaliacao.tipo} />;
  return (
    <p role="status" className="flex flex-wrap items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
      <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
      Você já avaliou {avaliacao.avaliadoNome} nesta doação.
      <Link href="/perfil/minhas-avaliacoes" className="font-semibold underline">Ver minhas avaliações</Link>
    </p>
  );
}

/**
 * O anúncio aberto, dentro do modal. É a única visualização de anúncio do site:
 * Explorar, perfil público, Meus anúncios, Minhas solicitações e administração mudam só as ações.
 */
export async function DetalheDoacao({ id, fecharHref, modo = "publico", acoes, gerenciar }: {
  id: string;
  fecharHref: string;
  modo?: ModoAnuncio;
  /** Ações próprias da tela (solicitação, moderação). Substituem o bloco de interesse; a função recebe o anúncio carregado. */
  acoes?: ReactNode | ((item: DetalheAnuncio) => ReactNode);
  /** Modo dono: recebe o anúncio, as fotos e o bloco de avaliação, e devolve a tela de gestão com edição no lugar. */
  gerenciar?: (item: DetalheAnuncio, fotos: FotoAnuncio[], avaliacao: ReactNode) => ReactNode;
}) {
  const sessao = await lerSessao();
  let item: DetalheAnuncio;
  try {
    item = await fetchApi<DetalheAnuncio>(`itemdoacao/${id}`, { token: sessao.token, signal: AbortSignal.timeout(10000) });
  } catch (erro) {
    const naoEncontrado = erro instanceof ErroApi && erro.status === 404;
    return (
      <AnuncioModal fecharHref={fecharHref} titulo="Anúncio indisponível">
        <div className="space-y-4 p-8 pr-20">
          <h2 className="text-2xl font-bold text-slate-950">{naoEncontrado ? "Este anúncio não existe mais" : "Não foi possível abrir o anúncio"}</h2>
          <p role="alert" className="text-slate-600">{naoEncontrado ? "Ele pode ter sido removido pelo doador ou pela moderação." : "Verifique sua conexão e tente de novo."}</p>
          {!naoEncontrado && <FeedRetry />}
        </div>
      </AnuncioModal>
    );
  }

  const fotos = fotosDoAnuncio(item);
  const { token, usuario, falhou } = sessao;
  const proprio = !!usuario && usuario._id === item.usuario_id?._id;
  const avaliacao = modo === "admin" ? null : <BlocoAvaliacao itemId={item._id} avaliacao={await situacaoAvaliacao(item, usuario, token)} />;
  // Gestão só para o dono; um id alheio na URL cai na visualização pública.
  if (modo === "dono" && gerenciar && proprio) {
    return <AnuncioModal fecharHref={fecharHref} titulo={item.titulo}>{gerenciar(item, fotos, avaliacao)}</AnuncioModal>;
  }
  const retorno = `/busca?anuncio=${item._id}`;

  const interesse = (typeof acoes === "function" ? acoes(item) : acoes) ?? (
    item.status !== "DISPONIVEL" ? (
      <p role="status" className={aviso}>Este item não está disponível para novos interesses.</p>
    ) : proprio ? (
      <Link href={`/perfil/meus-anuncios?anuncio=${item._id}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-800 px-5 font-semibold text-white hover:bg-blue-900">
        <Settings2 className="size-4" aria-hidden="true" />Gerenciar meu anúncio
      </Link>
    ) : falhou ? (
      <section role="alert" className={aviso}><p>Não foi possível verificar sua conta. Tente novamente.</p><FeedRetry /></section>
    ) : !usuario ? (
      <Link href={`/login?redirect=${encodeURIComponent(retorno)}`} className="inline-flex min-h-11 items-center rounded-xl bg-blue-800 px-5 font-semibold text-white hover:bg-blue-900">
        Entrar para manifestar interesse
      </Link>
    ) : usuario.situacao !== "ATIVO" ? (
      <p role="alert" className={aviso}>Sua conta precisa estar ativa para manifestar interesse.</p>
    ) : (
      <InteresseForm itemId={item._id} />
    )
  );

  return (
    <AnuncioModal fecharHref={fecharHref} titulo={item.titulo}>
      <CorpoAnuncio
        item={item}
        fotos={fotos}
        acoes={<>
          {interesse}
          {avaliacao}
        </>}
        rodape={modo === "admin" ? undefined : <>
          <CompartilharDoacao titulo={item.titulo} caminho={retorno} />
          {usuario?.situacao === "ATIVO" && !proprio && <DenunciaForm itemId={item._id} />}
        </>}
      />
    </AnuncioModal>
  );
}
