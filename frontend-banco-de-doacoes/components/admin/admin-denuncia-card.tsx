"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarDays, Flag, Package } from "lucide-react";
import type { AdminDenuncia } from "@/app/(protected)/admin/denuncias/actions";
import { AvatarUsuario } from "@/components/shared/avatar-usuario";
import { MOTIVOS_DENUNCIA, STATUS_DENUNCIA } from "@/lib/admin-filtros";
import { categoriaDoResumo, fotosOrdenadas, urlComAnuncio } from "@/lib/anuncio";
import { IconeCategoria } from "@/lib/categoria-icones";
import { fotoFeed } from "@/lib/feed";
import { cn } from "@/lib/utils";
import AdminDenunciaResolver from "./admin-denuncia-resolver";

interface Props {
    denuncia: AdminDenuncia;
}

const COR_STATUS: Record<string, string> = {
    EM_ANALISE: "bg-amber-50 text-amber-800 ring-amber-200",
    PROCEDENTE: "bg-red-50 text-red-700 ring-red-200",
    IMPROCEDENTE: "bg-slate-100 text-slate-700 ring-slate-200",
};
const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });

/** Denúncia com o alvo à vista: foto do anúncio (abre o modal) ou foto da pessoa (abre o perfil público). */
export default function AdminDenunciaCard({ denuncia }: Props) {
    const [resolvendo, setResolvendo] = useState(false);
    const busca = useSearchParams();
    const item = denuncia.tipo_alvo === "ITEM" ? denuncia.alvo_item_id : null;
    const pessoa = denuncia.tipo_alvo === "USUARIO" ? denuncia.alvo_usuario_id : null;
    const categoria = item ? categoriaDoResumo(item) : null;
    const foto = item ? fotoFeed({ fotos: fotosOrdenadas(item.fotos ?? []) }) : undefined;
    const destino = item
        ? urlComAnuncio("/admin/denuncias", Object.fromEntries(busca.entries()), item._id)
        : pessoa ? `/usuarios/${pessoa._id}` : undefined;
    const titulo = item?.titulo ?? pessoa?.nome ?? (denuncia.tipo_alvo === "ITEM" ? "Anúncio não encontrado" : "Usuário não encontrado");

    return (
        <article className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-4">
                {destino ? (
                    <Link href={destino} scroll={false} aria-label={item ? `Abrir o anúncio ${titulo}` : `Perfil público de ${titulo}`} className="shrink-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800">
                        {pessoa ? (
                            <AvatarUsuario nome={pessoa.nome} foto={pessoa.foto_perfil} className="size-20 text-2xl" />
                        ) : (
                            <span className="relative grid size-20 place-items-center overflow-hidden rounded-2xl bg-slate-100 text-slate-400">
                                {foto ? <Image src={foto} alt="" fill unoptimized sizes="80px" className="object-cover" /> : <Package className="size-7" aria-hidden="true" />}
                            </span>
                        )}
                    </Link>
                ) : (
                    <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Package className="size-7" aria-hidden="true" /></span>
                )}

                <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {item ? "Anúncio denunciado" : "Usuário denunciado"}
                        </p>
                        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold ring-1", COR_STATUS[denuncia.status] ?? COR_STATUS.IMPROCEDENTE)}>
                            {STATUS_DENUNCIA[denuncia.status] ?? denuncia.status}
                        </span>
                    </div>
                    <h3 className="break-words text-lg font-bold leading-snug text-slate-950">
                        {destino ? <Link href={destino} scroll={false} className="underline-offset-4 hover:text-blue-800 hover:underline">{titulo}</Link> : titulo}
                    </h3>
                    {item && (
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                            {categoria && <span className="inline-flex items-center gap-1.5"><IconeCategoria icone={categoria.icone} className="size-3.5" />{categoria.nome}</span>}
                            {(item.cidade || item.uf) && <span>{[item.cidade, item.uf].filter(Boolean).join(" / ")}</span>}
                        </p>
                    )}
                    {pessoa && <p className="break-all text-sm text-slate-600">{pessoa.email}</p>}
                </div>
            </div>

            <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
                <p className="inline-flex items-center gap-1.5 font-semibold text-red-800">
                    <Flag className="size-4" aria-hidden="true" />{MOTIVOS_DENUNCIA[denuncia.motivo] ?? denuncia.motivo}
                </p>
                <p className="whitespace-pre-line break-words text-slate-700">{denuncia.descricao}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
                <Link href={`/usuarios/${denuncia.denunciante_id._id}`} className="flex min-w-0 items-center gap-2 hover:text-blue-800">
                    <AvatarUsuario nome={denuncia.denunciante_id.nome} foto={denuncia.denunciante_id.foto_perfil} className="size-7 text-xs" />
                    <span className="truncate">Denunciado por <span className="font-medium">{denuncia.denunciante_id.nome}</span></span>
                </Link>
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <CalendarDays className="size-4" aria-hidden="true" />{data.format(new Date(denuncia.data_denuncia))}
                </span>
            </div>

            {(denuncia.resposta_admin || denuncia.acao_tomada) && (
                <div className="space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-700">
                    {denuncia.resposta_admin && <p><span className="font-semibold">Resposta:</span> {denuncia.resposta_admin}</p>}
                    {denuncia.acao_tomada && <p><span className="font-semibold">Ação tomada:</span> {denuncia.acao_tomada}</p>}
                    {denuncia.admin_id && <p className="text-xs text-slate-500">Analisada por {denuncia.admin_id.nome}</p>}
                </div>
            )}

            {denuncia.status === "EM_ANALISE" && (
                <button
                    type="button"
                    onClick={() => setResolvendo((atual) => !atual)}
                    aria-expanded={resolvendo}
                    className="inline-flex min-h-10 w-fit items-center rounded-xl bg-blue-800 px-4 text-sm font-semibold text-white hover:bg-blue-900"
                >
                    {resolvendo ? "Fechar resolução" : "Analisar denúncia"}
                </button>
            )}

            {resolvendo && denuncia.status === "EM_ANALISE" && (
                <AdminDenunciaResolver
                    denuncia={denuncia}
                    aoCancelar={() => setResolvendo(false)}
                    aoResolver={() => setResolvendo(false)}
                />
            )}
        </article>
    );
}
