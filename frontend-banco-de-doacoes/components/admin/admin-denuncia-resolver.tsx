"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { resolverDenunciaAction } from "@/app/(protected)/admin/denuncias/actions";
import { type AdminDenuncia } from "@/app/(protected)/admin/denuncias/actions";

interface Props {
    denuncia: AdminDenuncia;
    aoCancelar: () => void;
    aoResolver: () => void;
}

export default function AdminDenunciaResolver({
    denuncia,
    aoCancelar,
    aoResolver,
}: Props) {
    const queryClient = useQueryClient();

    const [resultado, setResultado] = useState<"PROCEDENTE" | "IMPROCEDENTE">("PROCEDENTE");

    const [resposta, setResposta] = useState(denuncia.resposta_admin ?? "");

    const [acao, setAcao] = useState(denuncia.acao_tomada ?? "");

    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");

    async function enviarResolucao() {
        setErro("");
        setSalvando(true);

        try {
            await resolverDenunciaAction(denuncia._id, {
                resultado_denuncia: resultado,
                resposta_admin: resposta,
                acao_tomada: acao,
            });

            await queryClient.invalidateQueries({
                queryKey: ["admin", "denuncias"],
            });

            aoResolver();
        } catch (e) {
            setErro(e instanceof Error ? e.message : "Não foi possível resolver a denúncia.");
        } finally {
            setSalvando(false);
        }
    }

    return (
        <section className="space-y-4 rounded-2xl border border-slate-200 p-4">
            <h3 className="font-semibold">
                Resolver denúncia
            </h3>

            <div className="space-y-2">
                <label
                    htmlFor={`resultado-${denuncia._id}`}
                    className="text-sm font-medium"
                >
                    Resultado da análise
                </label>

                <select
                    id={`resultado-${denuncia._id}`}
                    value={resultado}
                    onChange={(e) => setResultado(e.target.value as | "PROCEDENTE" | "IMPROCEDENTE")}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm"
                >
                    <option value="PROCEDENTE">
                        Procedente
                    </option>
                    <option value="IMPROCEDENTE">
                        Improcedente
                    </option>
                </select>
            </div>

            <div className="space-y-2">
                <label
                    htmlFor={`resposta-${denuncia._id}`}
                    className="text-sm font-medium"
                >
                    Resposta administrativa
                </label>

                <textarea
                    id={`resposta-${denuncia._id}`}
                    value={resposta}
                    onChange={(e) => setResposta(e.target.value)}
                    maxLength={1000}
                    required
                    rows={3}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm"
                    placeholder="Explique a decisão tomada…"
                />
            </div>

            <div className="space-y-2">
                <label
                    htmlFor={`acao-${denuncia._id}`}
                    className="text-sm font-medium"
                >
                    Ação tomada
                </label>

                <textarea
                    id={`acao-${denuncia._id}`}
                    value={acao}
                    onChange={(e) => setAcao(e.target.value)}
                    maxLength={500}
                    rows={2}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm"
                    placeholder="Descreva a medida adotada, se houver."
                />
            </div>

            {erro && (
                <p role="alert" className="text-sm text-red-700">
                    {erro}
                </p>
            )}

            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={aoCancelar}
                    disabled={salvando}
                    className="inline-flex min-h-10 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm disabled:opacity-50"
                >
                    Cancelar
                </button>

                <button
                    type="button"
                    onClick={enviarResolucao}
                    disabled={salvando || !resposta.trim()}
                    className="inline-flex min-h-10 items-center rounded-xl bg-blue-800 px-4 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
                >
                    {salvando ? "Salvando…" : "Confirmar resolução"}
                </button>
            </div>
        </section>
    );
}
