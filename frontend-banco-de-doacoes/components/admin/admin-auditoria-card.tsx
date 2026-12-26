import Image from "next/image";
import Link from "next/link";
import { Ban, Gavel, KeyRound, Package, PackageX, RotateCcw, UserX, type LucideIcon } from "lucide-react";
import { AvatarUsuario } from "@/components/shared/avatar-usuario";
import { ACOES_AUDITORIA } from "@/lib/admin-filtros";
import { fotoFeed } from "@/lib/feed";
import { cn } from "@/lib/utils";
import type { AdminAuditoria } from "@/types/admin-auditoria";

interface AuditoriaCardProps {
    auditoria: AdminAuditoria;
}

// Cada ação tem ícone e cor próprios, para a linha do tempo ser lida de relance.
const ACAO: Record<string, { icone: LucideIcon; cor: string }> = {
    BLOQUEIO_USUARIO: { icone: Ban, cor: "bg-red-50 text-red-700 ring-red-100" },
    DESBLOQUEIO_USUARIO: { icone: RotateCcw, cor: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
    INATIVACAO_USUARIO: { icone: UserX, cor: "bg-slate-100 text-slate-700 ring-slate-200" },
    ALTERACAO_ACESSO_USUARIO: { icone: KeyRound, cor: "bg-violet-50 text-violet-700 ring-violet-100" },
    CANCELAMENTO_ITEM: { icone: PackageX, cor: "bg-amber-50 text-amber-800 ring-amber-100" },
    RESOLUCAO_DENUNCIA: { icone: Gavel, cor: "bg-blue-50 text-blue-800 ring-blue-100" },
};
const hora = new Intl.DateTimeFormat("pt-BR", { timeStyle: "short", timeZone: "America/Sao_Paulo" });
const dia = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });
const RESULTADO: Record<string, string> = { PROCEDENTE: "Procedente", IMPROCEDENTE: "Improcedente" };

/** Um registro da trilha de auditoria: quem fez, o quê, em quem e por quê. */
export default function AuditoriaCard({ auditoria }: AuditoriaCardProps) {
    const quando = new Date(auditoria.data_acao);
    const admin = typeof auditoria.administrador_id === "object" ? auditoria.administrador_id : null;
    const alvo = typeof auditoria.alvo_id === "object" ? auditoria.alvo_id : null;
    const acao = ACAO[auditoria.tipo_acao] ?? { icone: Gavel, cor: "bg-slate-100 text-slate-700 ring-slate-200" };
    const Icone = acao.icone;
    const nomeAlvo = alvo?.nome || alvo?.titulo || (alvo?.motivo ? `Denúncia: ${alvo.motivo.replaceAll("_", " ").toLowerCase()}` : "Alvo indisponível");
    const linkAlvo = alvo?._id
        ? auditoria.tipo_alvo === "USUARIO" ? `/usuarios/${alvo._id}`
        : auditoria.tipo_alvo === "ITEM" ? `/admin/itens?anuncio=${alvo._id}`
        : undefined
        : undefined;
    const fotoItem = auditoria.tipo_alvo === "ITEM" ? fotoFeed({ fotos: (alvo?.fotos ?? []).map((foto, ordem) => ({ _id: String(ordem), ...foto })) }) : undefined;
    const detalhes = [
        auditoria.resultado_denuncia && ["Resultado", RESULTADO[auditoria.resultado_denuncia] ?? auditoria.resultado_denuncia],
        auditoria.resposta_administrativa && ["Resposta", auditoria.resposta_administrativa],
        auditoria.acao_tomada && ["Ação tomada", auditoria.acao_tomada],
        auditoria.suspensao_ate && ["Suspenso até", dia.format(new Date(auditoria.suspensao_ate))],
    ].filter((par): par is [string, string] => Array.isArray(par));

    const miniatura = auditoria.tipo_alvo === "USUARIO" && alvo?.nome
        ? <AvatarUsuario nome={alvo.nome} foto={alvo.foto_perfil} className="size-8 text-xs" />
        : auditoria.tipo_alvo === "ITEM"
            ? <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                {fotoItem ? <Image src={fotoItem} alt="" fill unoptimized sizes="32px" className="object-cover" /> : <Package className="size-4" aria-hidden="true" />}
              </span>
            : null;

    return (
        <li className="group relative flex gap-4 pb-6 last:pb-0">
            <span aria-hidden="true" className="absolute bottom-0 left-5 top-11 w-px bg-slate-200 group-last:hidden" />
            <span className={cn("relative grid size-10 shrink-0 place-items-center rounded-2xl ring-1", acao.cor)}>
                <Icone className="size-5" aria-hidden="true" />
            </span>
            <article className="min-w-0 flex-1 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h3 className="font-semibold text-slate-950">{ACOES_AUDITORIA[auditoria.tipo_acao] ?? auditoria.tipo_acao}</h3>
                    <time dateTime={auditoria.data_acao} className="text-xs text-slate-500">{dia.format(quando)} às {hora.format(quando)}</time>
                </header>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                        {miniatura}
                        {linkAlvo
                            ? <Link href={linkAlvo} className="truncate font-medium text-slate-900 underline-offset-4 hover:text-blue-800 hover:underline">{nomeAlvo}</Link>
                            : <span className="truncate font-medium text-slate-900">{nomeAlvo}</span>}
                    </span>
                    {alvo?.email && <span className="break-all text-slate-500">{alvo.email}</span>}
                </div>

                {auditoria.justificativa && (
                    <blockquote className="whitespace-pre-line break-words border-l-2 border-slate-300 pl-3 text-sm text-slate-700">{auditoria.justificativa}</blockquote>
                )}

                {detalhes.length > 0 && (
                    <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                        {detalhes.map(([rotulo, valor]) => (
                            <div key={rotulo} className="contents">
                                <dt className="font-medium text-slate-500">{rotulo}</dt>
                                <dd className="break-words text-slate-800">{valor}</dd>
                            </div>
                        ))}
                    </dl>
                )}

                <footer className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <AvatarUsuario nome={admin?.nome ?? "?"} foto={admin?.foto_perfil} className="size-6 text-[10px]" />
                    <span>Por <span className="font-medium text-slate-700">{admin?.nome || "Administrador indisponível"}</span></span>
                </footer>
            </article>
        </li>
    );
}
