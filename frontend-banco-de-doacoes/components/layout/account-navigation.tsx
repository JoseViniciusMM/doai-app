import Link from "next/link";
import { cache } from "react";
import { Bell, LogIn } from "lucide-react";
import { getToken } from "@/lib/auth-server";
import { ErroApi, fetchApi } from "@/lib/api";
import UserDropdown from "@/components/layout/user-dropdown";
import type { Usuario } from "@/types/usuario";

export const LINK_CABECALHO = "inline-flex items-center gap-1.5 text-slate-500 decoration-2 underline-offset-8 transition-colors hover:text-blue-800 hover:underline";

export const buscarUsuarioLogado = cache(async (): Promise<Usuario | null | "indisponivel"> => {
  const token = await getToken();
  if (!token) return null;
  try { return await fetchApi<Usuario>("perfil", { token, signal: AbortSignal.timeout(10000) }); }
  catch (erro) {
    return erro instanceof ErroApi && [401, 498].includes(erro.status) ? null : "indisponivel";
  }
});

// Sem contador (falha ou API fora) o sino aparece sem número, nunca com um valor inventado.
const contarNaoLidas = cache(async (): Promise<number | null> => {
  const token = await getToken();
  if (!token) return null;
  try {
    const { nao_lidas } = await fetchApi<{ nao_lidas: number }>("notificacoes/contador", { token, signal: AbortSignal.timeout(10000) });
    return Number.isSafeInteger(nao_lidas) && nao_lidas >= 0 ? nao_lidas : null;
  } catch {
    return null;
  }
});

export async function AccountNavigation() {
  const usuario = await buscarUsuarioLogado();
  if (usuario === "indisponivel") return <Link href="/perfil" className="text-blue-700 underline">Minha conta (temporariamente indisponível)</Link>;
  if (!usuario) return <><Link href="/login" className={LINK_CABECALHO}><LogIn className="size-4" aria-hidden="true" />Entrar</Link><Link href="/cadastro" className="rounded-lg bg-blue-800 px-4 py-2.5 text-white hover:bg-blue-900">Criar conta</Link></>;
  const naoLidas = await contarNaoLidas();
  return (
    <>
      <Link href="/perfil/notificacoes" className={LINK_CABECALHO} aria-label={naoLidas ? `Notificações: ${naoLidas} não lidas` : "Notificações"}>
        <span className="relative">
          <Bell className="size-4" aria-hidden="true" />
          {!!naoLidas && <span aria-hidden="true" className="absolute -right-2 -top-2 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">{naoLidas > 99 ? "99+" : naoLidas}</span>}
        </span>
        <span className="max-sm:sr-only">Notificações</span>
      </Link>
      <UserDropdown usuario={{ id: usuario._id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil, foto: usuario.foto_perfil }} />
    </>
  );
}
