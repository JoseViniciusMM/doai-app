"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const ROTULOS = ["Ruim", "Regular", "Boa", "Muito boa", "Excelente"];

type SeletorEstrelasProps = {
  /** Com `name`, a nota vai junto no envio do formulário e o campo passa a ser obrigatório. */
  name?: string;
  valor?: number;
  onChange?: (nota: number) => void;
  disabled?: boolean;
  tamanho?: "sm" | "md";
};

// Estrelas acendem ao passar o mouse e a nota fica marcada no clique.
export function SeletorEstrelas({ name, valor, onChange, disabled = false, tamanho = "md" }: SeletorEstrelasProps) {
  const [interna, setInterna] = useState(0);
  const [previa, setPrevia] = useState(0);
  const nota = valor ?? interna;
  const acesas = previa || nota;
  const icone = tamanho === "sm" ? "size-5" : "size-7";

  function escolher(n: number) {
    if (valor === undefined) setInterna(n);
    onChange?.(n);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Nota" className="flex items-center" onMouseLeave={() => setPrevia(0)}>
        {ROTULOS.map((rotulo, indice) => {
          const n = indice + 1;
          return (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={() => escolher(n)}
              onMouseEnter={() => setPrevia(n)}
              onFocus={() => setPrevia(n)}
              onBlur={() => setPrevia(0)}
              aria-label={`Nota ${n}`}
              aria-pressed={nota === n}
              title={`${n} ${n === 1 ? "estrela" : "estrelas"}: ${rotulo}`}
              className="rounded-md p-0.5 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-blue-800 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              <Star aria-hidden="true" className={cn(icone, "transition-colors", n <= acesas ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200")} />
            </button>
          );
        })}
      </div>
      <span aria-live="polite" className="min-w-20 text-sm font-medium text-slate-600">
        {acesas ? ROTULOS[acesas - 1] : "Escolha de 1 a 5"}
      </span>
      {name && (
        // Campo real para o formulário: invisível, mas o navegador ainda barra o envio sem nota.
        <input
          name={name}
          type="number"
          min={1}
          max={5}
          required
          value={nota || ""}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />
      )}
    </div>
  );
}
