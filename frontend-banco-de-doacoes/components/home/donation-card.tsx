import Link from "next/link";
import type { ReactNode } from "react";
import { MapPin } from "lucide-react";
import { FeedPhoto } from "@/components/feed/feed-photo";
import { IconeCategoria } from "@/lib/categoria-icones";
import { STATUS_ANUNCIO } from "@/lib/anuncio";
import { cn } from "@/lib/utils";
import { CONDICOES, type ItemFeed } from "@/types/feed";
import type { StatusItem } from "@/types/item-doacao";

/**
 * Card único de anúncio: Explorar, perfil público, Meus anúncios, Solicitações e administração.
 * Cada tela adapta só o selo de status e o rodapé; foto, categoria, título e local não mudam.
 */
export function DonationCard({ item, src, href, selecionado = false, status, rodape }: {
  item: ItemFeed;
  src?: string;
  href: string;
  selecionado?: boolean;
  status?: StatusItem;
  rodape?: ReactNode;
}) {
  const local = [item.cidade, item.uf].filter(Boolean).join(" / ") || "Localização não informada";
  const selo = status ? STATUS_ANUNCIO[status] : null;

  return (
    <Link
      href={href}
      scroll={false}
      aria-current={selecionado ? "true" : undefined}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        selecionado ? "border-blue-500 ring-2 ring-blue-500" : "border-slate-200 hover:border-blue-200"
      )}
    >
      <article className="flex flex-1 flex-col">
        <div className="relative">
          <FeedPhoto src={src} titulo={item.titulo} />
          {selo && (
            <span className={cn("absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ring-1 backdrop-blur", selo.classe)}>
              <span aria-hidden="true" className={cn("size-1.5 rounded-full", selo.ponto)} />
              {selo.nome}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-blue-900">
            <IconeCategoria icone={item.categoria_id?.icone} className="size-3.5" />
            {item.categoria_id?.nome || "Doação"}
          </p>
          <h3 className="break-words text-lg font-bold leading-snug text-slate-950 group-hover:text-blue-800">{item.titulo}</h3>
          <p className="text-sm text-slate-600">{CONDICOES[item.condicao_item] ?? "Condição não informada"}</p>
          <p className="flex items-center gap-1.5 text-sm text-slate-500"><MapPin className="size-4 shrink-0 text-blue-800" aria-hidden="true" />{local}</p>
          {rodape && <div className="mt-auto border-t border-slate-100 pt-3 text-sm text-slate-600">{rodape}</div>}
        </div>
      </article>
    </Link>
  );
}
