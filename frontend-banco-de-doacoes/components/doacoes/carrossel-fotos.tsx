"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

const INTERVALO_MS = 5000;

/** Fotos do anúncio passando sozinhas; pausa com o mouse, com foco ou com movimento reduzido. */
export function CarrosselFotos({ fotos, titulo }: { fotos: { id: string; src?: string }[]; titulo: string }) {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [falhas, setFalhas] = useState<Set<string>>(() => new Set());
  const total = fotos.length;

  const ir = useCallback((indice: number) => setAtual(((indice % total) + total) % total), [total]);

  useEffect(() => {
    if (total < 2 || pausado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setAtual(indice => (indice + 1) % total), INTERVALO_MS);
    return () => window.clearInterval(timer);
  }, [total, pausado]);

  if (total === 0) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-2xl bg-slate-100 text-slate-500">
        <ImageOff className="size-8" aria-hidden="true" />
        <span className="text-sm">Sem fotos</span>
      </div>
    );
  }

  return (
    <section
      aria-roledescription="carrossel"
      aria-label={`Fotos de ${titulo}`}
      className="space-y-3"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocusCapture={() => setPausado(true)}
      onBlurCapture={() => setPausado(false)}
      onKeyDown={evento => {
        if (evento.key === "ArrowLeft") ir(atual - 1);
        if (evento.key === "ArrowRight") ir(atual + 1);
      }}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
        <div
          className="flex h-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${atual * 100}%)` }}
        >
          {fotos.map((foto, indice) => (
            <div
              key={foto.id}
              role="group"
              aria-roledescription="foto"
              aria-label={`${indice + 1} de ${total}`}
              aria-hidden={indice !== atual}
              className="relative h-full w-full shrink-0"
            >
              {foto.src && !falhas.has(foto.id) ? (
                <Image
                  src={foto.src}
                  alt={`${titulo} — foto ${indice + 1}`}
                  fill
                  unoptimized
                  priority={indice === 0}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  onError={() => setFalhas(anteriores => new Set(anteriores).add(foto.id))}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
                  <ImageOff className="size-8" aria-hidden="true" />
                  <span className="text-sm">Foto indisponível</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {total > 1 && (
          <>
            <button type="button" onClick={() => ir(atual - 1)} aria-label="Foto anterior" className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md transition hover:scale-105 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800">
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => ir(atual + 1)} aria-label="Próxima foto" className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md transition hover:scale-105 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800">
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
              {fotos.map((foto, indice) => (
                <span key={foto.id} className={cn("h-1.5 rounded-full shadow transition-all duration-300", indice === atual ? "w-6 bg-white" : "w-1.5 bg-white/70")} />
              ))}
            </div>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {fotos.map((foto, indice) => (
            <button
              key={foto.id}
              type="button"
              onClick={() => ir(indice)}
              aria-label={`Ver foto ${indice + 1}`}
              aria-current={indice === atual ? "true" : undefined}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl bg-slate-100 ring-2 ring-offset-2 transition focus-visible:outline-none",
                indice === atual ? "ring-blue-700" : "ring-transparent opacity-70 hover:opacity-100 focus-visible:ring-blue-300"
              )}
            >
              {foto.src && !falhas.has(foto.id) && <Image src={foto.src} alt="" fill unoptimized sizes="96px" className="object-cover" />}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
