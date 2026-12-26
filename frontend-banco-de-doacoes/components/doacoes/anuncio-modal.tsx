"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";

/**
 * Moldura do anúncio aberto: centralizada, sobre fundo desfocado. O estado vive na URL
 * (`?anuncio=<id>`), então fechar volta para `fecharHref` com os filtros da tela intactos.
 */
export function AnuncioModal({ fecharHref, titulo, children }: { fecharHref: string; titulo: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <DialogPrimitive.Root open onOpenChange={aberto => { if (!aberto) router.push(fecharHref, { scroll: false }); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-md duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          aria-label={titulo}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-6xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[28px] bg-white text-slate-900 shadow-2xl shadow-slate-950/30 outline-none duration-200 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 sm:max-h-[calc(100dvh-4rem)]"
        >
          <DialogPrimitive.Title className="sr-only">{titulo}</DialogPrimitive.Title>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
          <DialogPrimitive.Close aria-label="Fechar anúncio" className="absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-full bg-white/90 text-slate-700 shadow-md ring-1 ring-slate-200 transition hover:bg-white hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800">
            <XIcon className="size-5" aria-hidden="true" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
