"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Star, Pencil, Trash2 } from "lucide-react";
import { AvatarUsuario } from "@/components/shared/avatar-usuario";
import { atualizarAvaliacao, removerAvaliacao } from "@/app/(protected)/perfil/minhas-avaliacoes/actions";
import { cn } from "@/lib/utils";
import { SeletorEstrelas } from "@/components/shared/seletor-estrelas";

export type AvaliacaoCardProps = {
  id: string;
  autor: string;
  estrelas: number;
  tempo: string;
  texto: string | null;
  item: string;
  feitaPorMim: boolean;
  /** Quem aparece no cartão (o avaliador, ou o avaliado quando fui eu que avaliei): foto e link para o perfil público. */
  pessoa?: { id: string; nome: string; foto?: string | null };
  /** Abre o anúncio avaliado. */
  itemId?: string;
};

export function AvaliacaoCard({
  id,
  autor,
  estrelas,
  tempo,
  texto,
  item,
  feitaPorMim,
  pessoa,
  itemId,
}: AvaliacaoCardProps) {
  const [editando, setEditando] = useState(false);
  const [nota, setNota] = useState(estrelas);
  const [comentario, setComentario] = useState(texto ?? "");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();

  function abrirEdicao() {
    setNota(estrelas);
    setComentario(texto ?? "");
    setErro(null);
    setEditando(true);
  }

  function salvar() {
    setErro(null);
    startTransition(async () => {
      const resultado = await atualizarAvaliacao(id, { nota, comentario });
      if (resultado?.erro) setErro(resultado.erro);
      else setEditando(false);
    });
  }

  function remover() {
    if (!window.confirm("Remover esta avaliação? Essa ação não pode ser desfeita.")) return;

    setErro(null);
    startTransition(async () => {
      const resultado = await removerAvaliacao(id);
      if (resultado?.erro) setErro(resultado.erro);
    });
  }

  return (
    <div className={cn("flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm", pendente && "opacity-60")}>
      {pessoa && (
        <Link href={`/usuarios/${pessoa.id}`} aria-label={`Perfil de ${pessoa.nome}`} className="shrink-0 self-start rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800">
          <AvatarUsuario nome={pessoa.nome} foto={pessoa.foto} className="size-11 text-sm" />
        </Link>
      )}
      <div className="min-w-0 flex-1">
      {/* Informações do Autor e Estrelas */}
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        {pessoa ? <Link href={`/usuarios/${pessoa.id}`} className="font-semibold text-slate-900 hover:text-blue-800 hover:underline">{autor}</Link> : <span className="font-semibold text-slate-900">{autor}</span>}
        {editando ? (
          <SeletorEstrelas tamanho="sm" valor={nota} onChange={setNota} disabled={pendente} />
        ) : (
          <div className="flex items-center gap-0.5" role="img" aria-label={`${estrelas} de 5 estrelas`}>
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className={cn("h-4 w-4", index < estrelas ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200")} />
            ))}
          </div>
        )}
        <span className="text-sm text-slate-400">· {tempo}</span>
      </div>

      {/* Texto da Avaliação */}
      {editando ? (
        <textarea
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          disabled={pendente}
          rows={3}
          maxLength={2000}
          aria-label="Comentário da avaliação"
          placeholder="Escreva um comentário (opcional)"
          className="mb-2 w-full resize-none rounded-xl border border-gray-200 px-3 py-2 text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
        />
      ) : (
        texto && <p className="text-gray-700 mb-1">{texto}</p>
      )}

      {/* Referência do Item */}
      <p className={cn("text-sm text-slate-500", feitaPorMim && "mb-4")}>
        Sobre: {itemId ? <Link href={`/busca?anuncio=${itemId}`} className="font-medium text-blue-800 hover:underline">{item}</Link> : item}
      </p>

      {erro && <p role="alert" className="mb-3 text-sm text-red-600">{erro}</p>}

      {/* Botões de Ação (só o autor pode editar/remover) */}
      {feitaPorMim && (
        <div className="flex items-center gap-3">
          {editando ? (
            <>
              <button
                type="button"
                onClick={salvar}
                disabled={pendente}
                className="flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-colors bg-blue-600 text-white hover:bg-blue-700"
              >
                {pendente ? "Salvando…" : "Salvar"}
              </button>
              <button
                type="button"
                onClick={() => setEditando(false)}
                disabled={pendente}
                className="flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-colors bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                Cancelar
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={abrirEdicao}
                disabled={pendente}
                className="flex items-center gap-2 rounded-full bg-gray-100 px-4 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
              >
                <Pencil className="h-4 w-4" />
                Editar
              </button>

              <button
                type="button"
                onClick={remover}
                disabled={pendente}
                className="flex items-center gap-2 rounded-full bg-red-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-wait disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                {pendente ? "Removendo…" : "Remover"}
              </button>

            </>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
