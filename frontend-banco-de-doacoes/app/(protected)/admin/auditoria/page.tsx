"use client";
import { plural } from "@/lib/utils";

import AuditoriaCard from "@/components/admin/admin-auditoria-card";
import { AdminCardHeader } from "@/components/admin/admin-card-header";
import { ClipboardList } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useQueryStates, parseAsInteger } from "nuqs";
import { BarraFiltros } from "@/components/shared/barra-filtros";
import { PaginacaoLinks } from "@/components/shared/paginacao-links";
import { useFiltrosUrl } from "@/hooks/use-filtros-url";
import { FILTROS_AUDITORIA } from "@/lib/admin-filtros";
import { buscarAuditorias } from "./actions";

export default function AdminAuditoriaPage() {
    const [{ pagina, limit }, setQuery] = useQueryStates({
        pagina: parseAsInteger.withDefault(1),
        limit: parseAsInteger.withDefault(10),
    });

    const filtros = useFiltrosUrl(FILTROS_AUDITORIA);

    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ["admin", "auditoria", pagina, limit, filtros],
        queryFn: () => buscarAuditorias(pagina, limit, filtros),
    });

    const dados = data?.docs ?? [];

    // Atualiza limite e página juntos, numa única mudança de URL.
    function alterarLimite(novoLimite: number) {
        setQuery({ limit: novoLimite, pagina: 1 });
    }

    return (
        <div className="space-y-6">
            <AdminCardHeader titulo="Auditoria" icone={ClipboardList} descricao="Toda ação administrativa, da mais recente para a mais antiga: quem fez, em quem e com qual justificativa.">
                {data && plural(data.totalDocs, "registro", "registros")}
            </AdminCardHeader>

                <div className="space-y-4">
                    <BarraFiltros campos={FILTROS_AUDITORIA} id="filtros-auditoria" />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <label
                            htmlFor="limite-auditoria"
                            className="text-sm text-slate-600"
                        >
                            Registros por página:
                        </label>

                        <select
                            id="limite-auditoria"
                            value={limit}
                            onChange={(event) =>
                                alterarLimite(Number(event.target.value))
                            }
                            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                        </select>
                    </div>

                    {isPending && (
                        <p className="text-sm text-slate-500">
                            Carregando registros de auditoria...
                        </p>
                    )}

                    {isError && (
                        <div role="alert" className="space-y-2 text-sm text-red-600">
                          <p>
                            Não foi possível carregar os registros de auditoria.
                          </p>
                          <button type="button" onClick={() => refetch()} className="rounded-md border px-4 py-2 text-blue-800">Tentar novamente</button>
                        </div>
                    )}

                    {!isPending && !isError && dados.length === 0 && (
                        <p className="text-sm text-slate-500">
                            Nenhum registro de auditoria encontrado.
                        </p>
                    )}

                    {!isError && dados.length > 0 && (
                        <ol aria-label="Trilha de auditoria" className="pt-2">
                            {dados.map((auditoria) => (
                                <AuditoriaCard
                                    key={auditoria._id}
                                    auditoria={auditoria}
                                />
                            ))}
                        </ol>
                    )}

                    {data && data.totalPages > 1 && (
                        <div className="border-t pt-4">
                            <PaginacaoLinks
                                pagina={pagina}
                                totalPaginas={data.totalPages}
                                caminho="/admin/auditoria"
                                parametro="pagina"
                                rotulo="Paginação da auditoria"
                                extras={{ limit: String(limit), ...filtros }}
                            />
                        </div>
                    )}
                </div>
        </div>
    );
}