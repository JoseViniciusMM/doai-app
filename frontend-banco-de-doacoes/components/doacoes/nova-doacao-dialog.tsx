"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { NovaDoacaoForm } from "@/components/doacoes/nova-doacao-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CategoriaFeed } from "@/types/feed";

export function NovaDoacaoDialog({ categorias, cidade, uf, className, abertoInicial = false }: {
  categorias: CategoriaFeed[];
  cidade: string;
  uf: string;
  className?: string;
  /** Chega aberto pelos botões "Anunciar" da landing (`/busca?doar=1`). */
  abertoInicial?: boolean;
}) {
  const [aberto, setAberto] = useState(abertoInicial);
  const router = useRouter();

  function mudar(valor: boolean) {
    setAberto(valor);
    if (valor) return;
    // Tira o ?doar=1 para não reabrir ao recarregar; as duas rotas atualizam a lista com o anúncio novo.
    const url = new URL(window.location.href);
    if (url.searchParams.has("doar")) {
      url.searchParams.delete("doar");
      router.replace(url.pathname + url.search, { scroll: false });
    } else router.refresh();
  }

  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className={className}>
        <Plus aria-hidden="true" className="h-4 w-4" />
        Faça uma doação
      </button>
      <Dialog open={aberto} onOpenChange={mudar}>
        <DialogContent className="max-w-2xl lg:max-w-5xl">
          <DialogHeader className="border-b border-slate-100">
            <DialogTitle>Anunciar uma doação</DialogTitle>
            <DialogDescription>Descreva o item e combine a retirada com o interessado escolhido.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-5 [&>form]:border-0 [&>form]:p-0 [&>form]:shadow-none">
            {aberto && <NovaDoacaoForm categorias={categorias} cidade={cidade} uf={uf} />}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
