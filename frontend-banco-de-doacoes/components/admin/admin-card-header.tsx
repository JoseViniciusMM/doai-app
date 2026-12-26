import type { LucideIcon } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";

/**
 * Cabeçalho das telas do admin: ícone da seção, título, uma linha do que se faz ali e,
 * à direita, o resumo da lista. Sem título mantém o cartão antigo (usado em Problemas).
 */
export function AdminCardHeader({ titulo, descricao, icone: Icone, children }: {
  titulo?: string;
  descricao?: string;
  icone?: LucideIcon;
  children?: React.ReactNode;
} = {}) {
  if (titulo) {
    return (
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex min-w-0 items-start gap-3">
          {Icone && (
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-800 ring-1 ring-blue-100">
              <Icone className="size-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">{titulo}</h1>
            {descricao && <p className="max-w-2xl text-sm text-slate-600">{descricao}</p>}
          </div>
        </div>
        {children && <div className="text-sm text-slate-600">{children}</div>}
      </header>
    );
  }
  return (
    <Card className="w-full rounded-2xl border-slate-200 shadow-sm bg-white">
      <CardHeader className="p-5 sm:p-6 space-y-2">
        <CardTitle className="flex items-center gap-2 text-[#001f3f] text-xl font-bold tracking-tight">
          <ShieldCheck className="h-5 w-5 text-blue-600 stroke-[2.5px]" />
          Administração
        </CardTitle>
        <CardDescription className="text-slate-500 text-sm sm:text-base font-medium">
          Gestão de contas, moderação de anúncios e resolução de denúncias. Toda ação exige justificativa e fica registrada na trilha de auditoria.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
