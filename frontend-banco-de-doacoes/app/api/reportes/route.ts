import { getToken, validarSessaoNativa } from "@/lib/auth-server";
import { ErroDoacao, MAX_FOTO, validarFotos } from "@/lib/doacao-validation";
import { ehMesmaOrigem } from "@/lib/mesma-origem";
import { CATEGORIAS_REPORTE } from "@/lib/reportes";

const MAX_FOTOS = 3;
// Fotos mais os campos de texto; acima disso o corpo nem é lido.
const LIMITE_CORPO = MAX_FOTOS * MAX_FOTO + 64 * 1024;
const TEXTOS = { pagina: 300, passos: 2000, email_contato: 254, navegador: 500 } as const;

const resposta = (mensagem: string, status: number) => Response.json({ mensagem }, { status });

// Relato de problema com fotos: passa por aqui porque a server action limita o corpo a 1 MB.
export async function POST(request: Request) {
  if (!ehMesmaOrigem(request)) return resposta("Origem da solicitação inválida.", 403);
  const token = await getToken({ permitirLoginDev: false });
  if (!token || !(await validarSessaoNativa(token))) return resposta("Entre na sua conta para relatar um problema.", 401);

  const reader = request.body?.getReader();
  if (!reader) return resposta("Preencha o relato.", 400);
  try {
    const partes: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > LIMITE_CORPO) {
        await reader.cancel();
        return resposta(`Envie até ${MAX_FOTOS} fotos de até 4 MB cada.`, 413);
      }
      partes.push(value);
    }
    const dados = await new Response(new Blob(partes as BlobPart[]), {
      headers: { "content-type": request.headers.get("content-type") ?? "" },
    }).formData();

    const texto = (campo: string, maximo: number) => String(dados.get(campo) ?? "").trim().slice(0, maximo);
    const categoria = texto("categoria", 30);
    const descricao = texto("descricao", 2000);
    if (!Object.hasOwn(CATEGORIAS_REPORTE, categoria)) return resposta("Escolha o tipo do problema.", 400);
    if (descricao.length < 10) return resposta("Descreva o problema com pelo menos 10 caracteres.", 400);
    const fotos = dados.getAll("fotos").filter((foto): foto is File => foto instanceof File && foto.size > 0);
    validarFotos(fotos, MAX_FOTOS);

    // Reenvia só os campos conhecidos.
    const envio = new FormData();
    envio.set("categoria", categoria);
    envio.set("descricao", descricao);
    for (const [campo, maximo] of Object.entries(TEXTOS)) {
      const valor = texto(campo, maximo);
      if (valor) envio.set(campo, valor);
    }
    for (const foto of fotos) envio.append("fotos", foto, foto.name);

    const api = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!api) throw new Error("API indisponível");
    const retorno = await fetch(new URL("reportes", `${api.replace(/\/$/, "")}/`), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: envio,
      signal: AbortSignal.timeout(30000),
    });
    if (!retorno.ok) {
      const json = await retorno.json().catch(() => ({}));
      if ([401, 498].includes(retorno.status)) return resposta("Entre na sua conta para relatar um problema.", 401);
      const mensagem = [400, 403, 413, 429].includes(retorno.status) && (json.erro || json.message);
      return resposta(mensagem || "Não foi possível enviar agora. Tente novamente em instantes.", retorno.status);
    }
    return Response.json({ sucesso: true, mensagem: "Recebemos seu relato. Obrigado por ajudar a melhorar a Doaí!" });
  } catch (erro) {
    if (erro instanceof ErroDoacao) return resposta(erro.message, 400);
    console.error("Falha ao enviar relato de problema:", erro);
    return resposta("Não foi possível enviar agora. Tente novamente em instantes.", 502);
  } finally {
    reader.releaseLock();
  }
}
