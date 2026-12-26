import type { Metadata } from "next";
import { PublicSiteShell } from "@/components/home/public-site-shell";
import { HelpCenter } from "@/components/help/help-center";
import { buscarUsuarioLogado } from "@/components/layout/account-navigation";

export const metadata: Metadata = { title: "Ajuda | Doaí", description: "Orientações para encontrar, anunciar e combinar uma doação com segurança." };

export default async function AjudaPage() {
  // Relatar problema exige conta com cadastro completo; o e-mail de retorno já vem preenchido.
  const usuario = await buscarUsuarioLogado();
  const conta = usuario && usuario !== "indisponivel" ? usuario : undefined;
  // Com a API indisponível não dá para saber; o formulário abre e o envio confere a sessão.
  const acesso = !usuario ? "login" : conta && conta.cadastro_completo !== true ? "cadastro" : "ok";
  return <PublicSiteShell permitirCadastroIncompleto><HelpCenter acessoRelato={acesso} emailConta={conta?.email} /></PublicSiteShell>;
}
