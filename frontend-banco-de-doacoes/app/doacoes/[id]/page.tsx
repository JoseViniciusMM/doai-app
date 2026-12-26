import { notFound, permanentRedirect } from "next/navigation";
import { ID_DOACAO } from "@/lib/doacao-validation";

// O anúncio abre em modal na busca; o endereço antigo continua valendo para links já compartilhados.
export default async function DetalhesDoacao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ID_DOACAO.test(id)) notFound();
  permanentRedirect(`/busca?anuncio=${id}`);
}
