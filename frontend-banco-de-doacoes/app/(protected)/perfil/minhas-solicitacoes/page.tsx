import { redirect, unstable_rethrow } from "next/navigation";
import { Ban, CheckCircle2, Clock, User, XCircle } from "lucide-react";
import { fetchApiAutenticado, getUsuarioLogado } from "@/lib/auth-server";
import { categoriaDoResumo, urlComAnuncio } from "@/lib/anuncio";
import { ID_DOACAO } from "@/lib/doacao-validation";
import { fotoFeed } from "@/lib/feed";
import { lerPagina } from "@/lib/paginacao";
import { cn } from "@/lib/utils";
import { ConfirmarRecebimentoForm } from "@/components/perfil/confirmar-recebimento-form";
import { ContatoWhatsApp } from "@/components/perfil/contato-whatsapp";
import { CancelarSolicitacaoForm } from "@/components/perfil/cancelar-solicitacao-form";
import { DetalheDoacao } from "@/components/doacoes/detalhe-doacao";
import { DonationCard } from "@/components/home/donation-card";
import { FeedRetry } from "@/components/feed/feed-retry";
import { PaginacaoLinks } from "@/components/shared/paginacao-links";
import type { Paginado } from "@/types/api";
import type { ItemFeed } from "@/types/feed";
import type { Solicitacao, StatusSolicitacao } from "@/types/solicitacao";

const ITENS_POR_PAGINA = 6;
const CAMINHO = "/perfil/minhas-solicitacoes";

// Texto, estilo e ícone da tag de cada status da API
const statusInfo: Record<StatusSolicitacao, { label: string; className: string; Icon: typeof Clock }> = {
  PENDENTE: { label: "Aguardando o doador", className: "bg-amber-50 text-amber-800", Icon: Clock },
  ACEITO: { label: "Aceita", className: "bg-emerald-50 text-emerald-800", Icon: CheckCircle2 },
  RECUSADO: { label: "Recusada", className: "bg-red-50 text-red-700", Icon: XCircle },
  CANCELADO: { label: "Cancelada", className: "bg-slate-100 text-slate-600", Icon: Ban },
  EXPIRADO: { label: "Expirada", className: "bg-slate-100 text-slate-600", Icon: Clock },
};

function formatarData(data: string) {
  return new Date(data).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function SeloSolicitacao({ status }: { status: StatusSolicitacao }) {
  const { label, className, Icon } = statusInfo[status];
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", className)}><Icon className="size-3.5" aria-hidden="true" />{label}</span>;
}

// O card de Explorar, com a situação da solicitação no rodapé.
function itemDoCard(solicitacao: Solicitacao): ItemFeed {
  const item = solicitacao.item_id;
  return {
    _id: item._id, titulo: item.titulo, cidade: item.cidade, uf: item.uf,
    condicao_item: item.condicao_item as ItemFeed["condicao_item"],
    categoria_id: categoriaDoResumo(item),
    fotos: item.fotos ?? [],
  };
}

// Ações da solicitação dentro do modal do anúncio. Sem edição: só acompanhar, cancelar e confirmar.
function AcoesSolicitacao({ solicitacao }: { solicitacao: Solicitacao }) {
  const aceita = solicitacao.status === "ACEITO";
  return (
    <div className="space-y-4">
      <section aria-label="Sua solicitação" className="space-y-3 rounded-2xl border border-slate-200 p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-slate-950">Sua solicitação</p>
          <SeloSolicitacao status={solicitacao.status} />
        </div>
        <p className="text-slate-500">Enviada em {formatarData(solicitacao.data_interesse)}</p>
        {solicitacao.mensagem_interessado && <p className="break-words rounded-xl bg-slate-50 p-3 text-slate-700">{solicitacao.mensagem_interessado}</p>}
        {solicitacao.resposta_doador && <p className="break-words text-slate-700"><span className="font-medium text-slate-900">Resposta do doador:</span> {solicitacao.resposta_doador}</p>}
      </section>

      {aceita && (
        <ContatoWhatsApp
          telefone={solicitacao.usuario_doador_id.telefone}
          nome={solicitacao.usuario_doador_id.nome}
          item={solicitacao.item_id.titulo}
          papel="interessado"
        />
      )}
      {aceita && solicitacao.item_id.status === "AGUARDANDO_CONFIRMACAO" && (
        <div className="space-y-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-950">
          <p>O doador confirmou a entrega. Confirme somente quando estiver com o item.</p>
          <ConfirmarRecebimentoForm interesseId={solicitacao._id} />
        </div>
      )}
      {aceita && solicitacao.item_id.status === "DOADO" && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />Recebimento confirmado. Esta doação foi concluída.
        </p>
      )}
      {/* Depois de aceita, desistir só enquanto o item está reservado: a partir da entrega o fluxo é confirmar. */}
      {(solicitacao.status === "PENDENTE" || (aceita && solicitacao.item_id.status === "RESERVADO")) && (
        <CancelarSolicitacaoForm interesseId={solicitacao._id} aceita={aceita} />
      )}
    </div>
  );
}

export default async function MinhasSolicitacoes({ searchParams }: { searchParams: Promise<{ page?: string; anuncio?: string }> }) {
  const query = await searchParams;
  const page = lerPagina(query.page);
  let resultado: Paginado<Solicitacao>;

  try {
    const usuario = await getUsuarioLogado();
    resultado = await fetchApiAutenticado<Paginado<Solicitacao>>("interesses", {
      params: { usuario_interessado_id: usuario._id, page, limit: ITENS_POR_PAGINA },
      signal: AbortSignal.timeout(10000),
    });
  } catch (erro) {
    unstable_rethrow(erro);
    return (
      <div className="w-full">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Minhas solicitações</h1>
          <p className="mt-1 text-slate-500">Doações nas quais você demonstrou interesse.</p>
        </div>
        <section role="alert" className="rounded-2xl border border-slate-200 bg-white p-6">
          <p>Não foi possível carregar suas solicitações.</p>
          <FeedRetry />
        </section>
      </div>
    );
  }

  if (page > Math.max(1, resultado.totalPages)) {
    redirect(`${CAMINHO}?page=${Math.max(1, resultado.totalPages)}`);
  }
  // O telefone do doador só vem no detalhe de uma solicitação aceita.
  const solicitacoes = await Promise.all(
    resultado.docs.map(async (solicitacao) => {
      if (solicitacao.status !== "ACEITO") return solicitacao;
      try {
        const detalhe = await fetchApiAutenticado<Solicitacao>(`interesses/${solicitacao._id}`, { signal: AbortSignal.timeout(10000) });
        return { ...solicitacao, ...detalhe, item_id: { ...solicitacao.item_id, ...detalhe.item_id } };
      } catch (erro) {
        unstable_rethrow(erro);
        return solicitacao;
      }
    })
  );

  const filtros = { page: resultado.page > 1 ? String(resultado.page) : undefined };
  const anuncio = query.anuncio && ID_DOACAO.test(query.anuncio) ? query.anuncio : undefined;
  const aberta = anuncio ? solicitacoes.find((solicitacao) => solicitacao.item_id._id === anuncio) : undefined;

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Minhas solicitações</h1>
        <p className="mt-1 text-slate-500">Abra uma doação para acompanhar o pedido, falar com o doador e confirmar o recebimento.</p>
      </div>

      {solicitacoes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
          {resultado.totalDocs === 0 ? "Você ainda não solicitou nenhuma doação." : "Nenhuma solicitação nesta página."}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {solicitacoes.map((solicitacao) => (
            <DonationCard
              key={solicitacao._id}
              item={itemDoCard(solicitacao)}
              src={fotoFeed({ fotos: solicitacao.item_id.fotos })}
              href={urlComAnuncio(CAMINHO, filtros, solicitacao.item_id._id)}
              selecionado={solicitacao === aberta}
              rodape={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <SeloSolicitacao status={solicitacao.status} />
                  <span className="flex min-w-0 items-center gap-1.5 text-slate-500"><User className="size-4 shrink-0" aria-hidden="true" /><span className="truncate">{solicitacao.usuario_doador_id.nome}</span></span>
                </div>
              }
            />
          ))}
        </div>
      )}

      {resultado.totalDocs > 0 && (
        <div className="mt-6 flex flex-col items-center gap-3 border-t border-slate-200 pt-4">
          <p className="text-sm text-slate-500">
            Mostrando {(resultado.page - 1) * ITENS_POR_PAGINA + 1}–{(resultado.page - 1) * ITENS_POR_PAGINA + solicitacoes.length} de {resultado.totalDocs}{" "}
            {resultado.totalDocs === 1 ? "solicitação" : "solicitações"}
          </p>
          <PaginacaoLinks
            pagina={resultado.page}
            totalPaginas={resultado.totalPages}
            caminho={CAMINHO}
            rotulo="Paginação das solicitações"
          />
        </div>
      )}

      {anuncio && (
        <DetalheDoacao
          key={anuncio}
          id={anuncio}
          modo="solicitacao"
          fecharHref={urlComAnuncio(CAMINHO, filtros)}
          acoes={aberta && <AcoesSolicitacao solicitacao={aberta} />}
        />
      )}
    </div>
  );
}
