import Link from "next/link";
import { Heart } from "lucide-react";

// Marca sobre o painel azul do login e do cadastro: mesmo desenho e animação do cabeçalho (MarcaDoai), em cores invertidas.
export function DoaiIconCustom() {
  return (
    <Link href="/" aria-label="Doaí, página inicial" className="group/marca flex items-center gap-2 rounded-2xl text-2xl font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300">
      <span className="grid size-10 place-items-center rounded-2xl bg-amber-400 text-blue-800 shadow-sm transition duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/marca:-rotate-8 group-hover/marca:scale-110 group-hover/marca:bg-amber-300 motion-reduce:transition-none motion-reduce:group-hover/marca:rotate-0 motion-reduce:group-hover/marca:scale-100">
        <Heart className="size-5 fill-current group-hover/marca:animate-[batida_900ms_ease-in-out_infinite] motion-reduce:animate-none" aria-hidden="true" />
      </span>
      <span className="tracking-wide transition-[letter-spacing] duration-300 group-hover/marca:tracking-wider motion-reduce:transition-none">Doaí</span>
    </Link>
  );
}
