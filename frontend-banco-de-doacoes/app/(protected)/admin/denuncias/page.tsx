import { ModeracaoAnuncio } from "@/components/admin/admin-item-card";
import { AdminDenunciasLista } from "@/components/admin/admin-denuncias-lista";
import { DetalheDoacao } from "@/components/doacoes/detalhe-doacao";
import { urlComAnuncio } from "@/lib/anuncio";
import { ID_DOACAO } from "@/lib/doacao-validation";

// A lista é cliente; o anúncio denunciado abre no mesmo modal de Explorar (?anuncio=), com a moderação.
export default async function AdminDenunciasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const anuncio = typeof query.anuncio === "string" && ID_DOACAO.test(query.anuncio) ? query.anuncio : undefined;
  const naUrl = Object.fromEntries(Object.entries(query).filter((par): par is [string, string] => typeof par[1] === "string"));

  return <>
    <AdminDenunciasLista />
    {anuncio && (
      <DetalheDoacao
        id={anuncio}
        modo="admin"
        fecharHref={urlComAnuncio("/admin/denuncias", naUrl)}
        acoes={(item) => <ModeracaoAnuncio item={{ _id: item._id, status: item.status, motivo_cancelamento: item.motivo_cancelamento }} />}
      />
    )}
  </>;
}
