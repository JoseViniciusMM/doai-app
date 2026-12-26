"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Gift, MapPin, ShieldCheck, Star } from "lucide-react";
import { AvatarUsuario } from "@/components/shared/avatar-usuario";
import { cn } from "@/lib/utils";
import { suspenderUsuario, reativarUsuario, inativarUsuario, alterarPerfilUsuario } from "@/app/(protected)/admin/usuarios/actions";
import type { AdminUsuario, ResultadoAcao } from "@/app/(protected)/admin/usuarios/actions";

interface Props {
    usuario: AdminUsuario;
}

type Acao =
    | { tipo: "suspender"; justificativa: string; suspensaoAte: string | null }
    | { tipo: "reativar" }
    | { tipo: "inativar" }
    | { tipo: "perfil"; perfil: "USUARIO" | "ADMINISTRADOR" };

const SITUACAO: Record<string, { nome: string; classe: string; ponto: string }> = {
    ATIVO: { nome: "Ativo", classe: "bg-emerald-50 text-emerald-800 ring-emerald-200", ponto: "bg-emerald-500" },
    SUSPENSO: { nome: "Suspenso", classe: "bg-red-50 text-red-700 ring-red-200", ponto: "bg-red-500" },
    INATIVO: { nome: "Inativo", classe: "bg-slate-100 text-slate-700 ring-slate-200", ponto: "bg-slate-500" },
};
const desde = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" });
const botao = "inline-flex min-h-9 items-center rounded-xl px-3.5 text-sm font-medium disabled:opacity-50";
const secundario = `${botao} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const perigo = `${botao} bg-red-600 font-semibold text-white hover:bg-red-700`;

export default function UsuarioCard({ usuario }: Props) {
    const queryClient = useQueryClient();
    const [justificativa, setJustificativa] = useState("");
    const [suspendendo, setSuspendendo] = useState(false);
    const [suspensaoAte, setSuspensaoAte] = useState(""); // "YYYY-MM-DD"
    const [dataMinimaSuspensao] = useState(() => {
        const amanha = new Date();
        amanha.setDate(amanha.getDate() + 1);

        return [
            amanha.getFullYear(),
            String(amanha.getMonth() + 1).padStart(2, "0"),
            String(amanha.getDate()).padStart(2, "0"),
        ].join("-");
    });

    const { mutate, isPending, error, reset } = useMutation({
        mutationFn: async (acao: Acao) => {
            let resultado: ResultadoAcao;

            if (acao.tipo === "suspender") {
                resultado = await suspenderUsuario(
                    usuario._id,
                    acao.justificativa,
                    acao.suspensaoAte
                );
            } else if (acao.tipo === "reativar") {
                resultado = await reativarUsuario(usuario._id);
            } else if (acao.tipo === "perfil") {
                resultado = await alterarPerfilUsuario(usuario._id, acao.perfil);
            } else {
                resultado = await inativarUsuario(usuario._id);
            }

            if (!resultado.ok) throw new Error(resultado.erro);
        },
        onSuccess: async () => {
            setSuspendendo(false);
            setJustificativa("");
            setSuspensaoAte("");
            await queryClient.invalidateQueries({ queryKey: ["adminUsuarios"] });
        },
    });

    function confirmarSuspensao() {
        if (!justificativa.trim()) return;

        // Suspende até o fim do dia escolhido, no fuso do navegador.
        const ate = suspensaoAte
            ? new Date(`${suspensaoAte}T23:59:59`).toISOString()
            : null;

        mutate({ tipo: "suspender", justificativa, suspensaoAte: ate });
    }

    function executarSimples(tipo: "reativar" | "inativar") {
        const verbo = tipo === "reativar" ? "Reativar" : "Inativar";
        if (!window.confirm(`${verbo} ${usuario.nome}?`)) return;
        mutate({ tipo });
    }

    const ehAdmin = usuario.perfil === "ADMINISTRADOR";
    const situacao = SITUACAO[usuario.situacao] ?? { nome: usuario.situacao, classe: "bg-slate-100 text-slate-700 ring-slate-200", ponto: "bg-slate-500" };
    const local = [usuario.cidade, usuario.uf].filter(Boolean).join(" / ");

    function alterarPerfil() {
        const pergunta = ehAdmin
            ? `Voltar ${usuario.nome} para usuário comum? A conta perde o acesso ao painel admin.`
            : `Tornar ${usuario.nome} administrador? A conta terá acesso a todo o painel admin.`;
        // A API revoga as sessões: a pessoa precisa entrar de novo.
        if (!window.confirm(`${pergunta}\n\nA pessoa será desconectada e precisará entrar de novo.`)) return;
        mutate({ tipo: "perfil", perfil: ehAdmin ? "USUARIO" : "ADMINISTRADOR" });
    }

    return (
        <article className="flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
                <Link href={`/usuarios/${usuario._id}`} aria-label={`Perfil público de ${usuario.nome}`} className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800">
                    <AvatarUsuario nome={usuario.nome} foto={usuario.foto_perfil} className="size-12 text-base" />
                </Link>
                <div className="min-w-0 flex-1">
                    <h2 className="break-words font-semibold leading-snug text-slate-950">
                        <Link href={`/usuarios/${usuario._id}`} className="underline-offset-4 hover:text-blue-800 hover:underline">{usuario.nome}</Link>
                    </h2>
                    <p className="break-all text-sm text-slate-500">{usuario.email}</p>
                </div>
                <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", situacao.classe)}>
                    <span aria-hidden="true" className={cn("size-1.5 rounded-full", situacao.ponto)} />{situacao.nome}
                </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
                {ehAdmin && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-blue-800"><ShieldCheck className="size-4" aria-hidden="true" />Administrador</span>
                )}
                {local && <span className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-slate-400" aria-hidden="true" />{local}</span>}
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4 text-slate-400" aria-hidden="true" />Desde {desde.format(new Date(usuario.data_cadastro))}</span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-sm">
                <div className="flex items-center gap-2">
                    <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                    <dt className="sr-only">Média de avaliações</dt>
                    <dd><span className="font-semibold text-slate-900">{usuario.total_avaliacoes ? usuario.media_avaliacoes.toFixed(1) : "–"}</span> <span className="text-slate-500">({usuario.total_avaliacoes})</span></dd>
                </div>
                <div className="flex items-center gap-2">
                    <Gift className="size-4 text-blue-800" aria-hidden="true" />
                    <dt className="sr-only">Doações concluídas</dt>
                    <dd><span className="font-semibold text-slate-900">{usuario.total_doacoes}</span> <span className="text-slate-500">{usuario.total_doacoes === 1 ? "doação" : "doações"}</span></dd>
                </div>
            </dl>

            {suspendendo ? (
                <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
                    <textarea
                        value={justificativa}
                        onChange={(e) => setJustificativa(e.target.value)}
                        placeholder="Justificativa da suspensão (obrigatória)"
                        rows={3}
                        className="w-full rounded-xl border p-2 text-sm"
                        disabled={isPending}
                    />
                    <label className="flex flex-col gap-1 text-sm text-gray-600">
                        Suspenso até (opcional)
                        <input
                            type="date"
                            value={suspensaoAte}
                            min={dataMinimaSuspensao}
                            onChange={(e) => setSuspensaoAte(e.target.value)}
                            disabled={isPending}
                            className="w-48 rounded-xl border p-2 text-sm"
                        />
                        <span className="text-xs text-gray-400">
                            Deixe em branco para suspender sem prazo.
                        </span>
                    </label>
                    <div className="flex gap-2">
                        <button
                            disabled={isPending || !justificativa.trim()}
                            onClick={confirmarSuspensao}
                            className={perigo}
                        >
                            Confirmar suspensão
                        </button>
                        <button
                            disabled={isPending}
                            onClick={() => {
                                setSuspendendo(false);
                                setJustificativa("");
                                setSuspensaoAte("");
                                reset();
                            }}
                            className={secundario}
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            ) : (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    {usuario.situacao === "ATIVO" && (
                        <button
                            disabled={isPending}
                            onClick={() => setSuspendendo(true)}
                            className={perigo}
                        >
                            Suspender
                        </button>
                    )}

                    {usuario.situacao === "SUSPENSO" && (
                        <button
                            disabled={isPending}
                            onClick={() => executarSimples("reativar")}
                            className={secundario}
                        >
                            Reativar
                        </button>
                    )}

                    {usuario.situacao !== "INATIVO" && (
                        <button
                            disabled={isPending}
                            onClick={() => executarSimples("inativar")}
                            className={secundario}
                        >
                            Inativar
                        </button>
                    )}

                    {(ehAdmin || usuario.situacao === "ATIVO") && (
                        <button
                            type="button"
                            disabled={isPending}
                            onClick={alterarPerfil}
                            className={secundario}
                        >
                            {ehAdmin ? "Voltar a usuário" : "Tornar administrador"}
                        </button>
                    )}
                </div>
            )}

            {error && (
                <p role="alert" className="mt-2 text-sm text-red-700">{error.message}</p>
            )}
        </article>
    );
}