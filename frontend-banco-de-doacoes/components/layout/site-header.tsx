import Link from "next/link";
import type { ReactNode } from "react";
import { CircleHelp, Compass, Heart } from "lucide-react";
import { AccountNavigation, LINK_CABECALHO } from "@/components/layout/account-navigation";
import { cn } from "@/lib/utils";

/** Marca do Doaí: mesma cor, tamanho e animação em todas as telas. O coração bate ao passar o mouse. */
export function MarcaDoai({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="Doaí, página inicial" className={cn("group/marca flex items-center gap-2 rounded-2xl text-2xl font-bold text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-800", className)}>
      <span className="grid size-10 place-items-center rounded-2xl bg-blue-800 text-white shadow-sm shadow-blue-900/20 transition duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/marca:-rotate-8 group-hover/marca:scale-110 group-hover/marca:bg-blue-700 group-hover/marca:shadow-lg group-hover/marca:shadow-blue-900/25 motion-reduce:transition-none motion-reduce:group-hover/marca:rotate-0 motion-reduce:group-hover/marca:scale-100">
        <Heart className="size-5 fill-current group-hover/marca:animate-[batida_900ms_ease-in-out_infinite] motion-reduce:animate-none" aria-hidden="true" />
      </span>
      <span className="transition-[letter-spacing,color] duration-300 group-hover/marca:tracking-wide group-hover/marca:text-blue-700 motion-reduce:transition-none">Doaí</span>
    </Link>
  );
}

/** Cabeçalho único do site: público, perfil e administração. */
export function SiteHeader({ inicio }: { inicio?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 min-h-20 border-b border-slate-200 bg-white">
      <nav aria-label="Navegação principal" className="flex w-full flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {inicio}
          <MarcaDoai />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm font-semibold sm:gap-x-5">
          <Link href="/busca" className={LINK_CABECALHO}><Compass className="size-4" aria-hidden="true" /><span className="max-sm:sr-only">Explorar doações</span></Link>
          <Link href="/ajuda" className={LINK_CABECALHO}><CircleHelp className="size-4" aria-hidden="true" /><span className="max-sm:sr-only">Ajuda</span></Link>
          <AccountNavigation />
        </div>
      </nav>
    </header>
  );
}
