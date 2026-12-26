"use client";

import { useActionState, useState } from "react";
import { Ban, Mail, ShieldAlert } from "lucide-react";
import { cancelarItemAdmin } from "@/app/(protected)/admin/itens/actions";
import { STATUS_ANUNCIO, type DetalheAnuncio } from "@/lib/anuncio";
import { cn } from "@/lib/utils";

const botao = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50";

/**
 * Painel de moderação dentro do modal do anúncio: o mesmo modal de Explorar,
 * com o contato do doador, o motivo de um cancelamento e o cancelamento com justificativa.
 */
export function ModeracaoAnuncio({ item, email }: {
  item: Pick<DetalheAnuncio, "_id" | "status" | "motivo_cancelamento">;
  email?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [resultado, cancelar, pendente] = useActionState(cancelarItemAdmin, { sucesso: false, mensagem: "" });
  const status = STATUS_ANUNCIO[item.status];
  const cancelavel = item.status !== "CANCELADO" && item.status !== "DOADO";
  const campoMotivo = `motivo-${item._id}`;

  return (
    <section aria-labelledby={`moderacao-${item._id}`} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`moderacao-${item._id}`} className="flex items-center gap-2 font-semibold text-slate-900">
          <ShieldAlert className="size-4 text-blue-800" aria-hidden="true" />Moderação
        </h3>
        {status && (
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", status.classe)}>
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", status.ponto)} />{status.nome}
          </span>
        )}
      </div>

      {email && (
        <p className="flex items-center gap-2 break-all text-sm text-slate-600">
          <Mail className="size-4 shrink-0" aria-hidden="true" />
          <a href={`mailto:${email}`} className="underline-offset-4 hover:underline">{email}</a>
        </p>
      )}

      {item.motivo_cancelamento && (
        <p className="break-words rounded-xl bg-red-50 p-3 text-sm text-red-800">
          <span className="font-semibold">Motivo do cancelamento:</span> {item.motivo_cancelamento}
        </p>
      )}

      {cancelavel && !aberto && !resultado.sucesso && (
        <button type="button" onClick={() => setAberto(true)} className={cn(botao, "border border-red-200 bg-white text-red-700 hover:bg-red-50")}>
          <Ban className="size-4" aria-hidden="true" />Cancelar anúncio
        </button>
      )}

      {cancelavel && aberto && !resultado.sucesso && (
        <form action={cancelar} aria-busy={pendente} className="space-y-3">
          <input type="hidden" name="id" value={item._id} />
          <label htmlFor={campoMotivo} className="block text-sm font-medium">
            Motivo da moderação
            <textarea
              id={campoMotivo}
              name="motivo"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              disabled={pendente}
              aria-describedby={`${campoMotivo}-ajuda`}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-normal focus-visible:outline-blue-600"
            />
          </label>
          <p id={`${campoMotivo}-ajuda`} className="text-xs text-slate-500">
            O doador recebe este motivo na notificação. Os interessados também são avisados. Mínimo de 10 caracteres.
          </p>
          <div className="flex flex-wrap gap-2">
            <button disabled={pendente} className={cn(botao, "bg-red-600 text-white hover:bg-red-700")}>
              {pendente ? "Cancelando…" : "Confirmar cancelamento"}
            </button>
            <button type="button" disabled={pendente} onClick={() => setAberto(false)} className={cn(botao, "border border-slate-300 bg-white")}>
              Voltar
            </button>
          </div>
        </form>
      )}

      {resultado.mensagem && (
        <p role={resultado.sucesso ? "status" : "alert"} className={`text-sm ${resultado.sucesso ? "text-emerald-700" : "text-red-700"}`}>
          {resultado.mensagem}
        </p>
      )}
    </section>
  );
}
