import { redirect } from "next/navigation";
import { fetchApiAutenticado } from "@/lib/auth-server";
import type { Usuario } from "@/types/usuario";

// Anunciar acontece no modal da busca. Esta rota só garante login e cadastro completo antes de abri-lo.
export default async function NovaDoacao() {
  const usuario = await fetchApiAutenticado<Usuario>("perfil", { signal: AbortSignal.timeout(10000) });
  if (usuario.cadastro_completo !== true || !usuario.cidade || !usuario.uf) redirect("/cadastro?origem=google");
  redirect("/busca?doar=1");
}
