"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, PackageCheck, Pencil, RotateCw, XCircle } from "lucide-react";
import { CorpoAnuncio } from "@/components/doacoes/corpo-anuncio";
import { OrdenarFotos, type FotoLocal } from "@/components/doacoes/ordenar-fotos";
import type { FotoAnuncio } from "@/components/doacoes/detalhe-doacao";
import { ContatoWhatsApp } from "@/components/perfil/contato-whatsapp";
import { CidadeSelect } from "@/components/shared/cidade-select";
import { UfSelect } from "@/components/shared/uf-select";
import { alterarAnuncio, carregarInteressados, ordenarFotosAnuncio, removerFotoAnuncio } from "@/app/(protected)/perfil/meus-anuncios/actions";
import type { DetalheAnuncio } from "@/lib/anuncio";
import { validarFotos } from "@/lib/doacao-validation";
import { cn } from "@/lib/utils";
import { CONDICOES, type CategoriaFeed } from "@/types/feed";
import type { InteresseAnuncio, ResultadoAnuncio } from "@/types/item-doacao";

const MAX_FOTOS = 5;
const botao = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-wait disabled:opacity-50";
const botaoPrimario = cn(botao, "border-blue-800 bg-blue-800 text-white hover:bg-blue-900");
const campo = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700";
const rotulo = "block text-sm font-medium text-slate-800";
const STATUS_INTERESSE: Record<InteresseAnuncio["status"], { nome: string; classe: string }> = {
  PENDENTE: { nome: "Aguardando resposta", classe: "bg-amber-50 text-amber-800" },
  ACEITO: { nome: "Aceito", classe: "bg-emerald-50 text-emerald-800" },
  RECUSADO: { nome: "Recusado", classe: "bg-slate-100 text-slate-600" },
  CANCELADO: { nome: "Cancelado", classe: "bg-slate-100 text-slate-600" },
  EXPIRADO: { nome: "Expirado", classe: "bg-slate-100 text-slate-600" },
};

type FotoEdicao = FotoLocal & { arquivo?: File };

/**
 * O anúncio do próprio doador, no mesmo modal de Explorar. Em vez de manifestar interesse,
 * o dono responde interessados, confirma a entrega, cancela e edita tudo ali mesmo.
 */
export function GerenciarAnuncio({ item, fotos, ativo, categorias, avaliacao }: {
  item: DetalheAnuncio;
  fotos: FotoAnuncio[];
  ativo: boolean;
  categorias: CategoriaFeed[];
  /** Avaliação de quem recebeu a doação, montada no servidor pelo DetalheDoacao. */
  avaliacao?: ReactNode;
}) {
  const [editando, setEditando] = useState(false);
  const [aviso, setAviso] = useState<ResultadoAnuncio | null>(null);

  if (editando) {
    return <EditarAnuncio item={item} fotos={fotos} categorias={categorias} onFechar={(resultado) => { setAviso(resultado ?? null); setEditando(false); }} />;
  }
  return (
    <CorpoAnuncio
      item={item}
      fotos={fotos}
      acoes={<>
        <PainelDono key={item.status} item={item} ativo={ativo} aviso={aviso} onEditar={() => { setAviso(null); setEditando(true); }} />
        {avaliacao}
      </>}
    />
  );
}

function Mensagem({ resultado }: { resultado: ResultadoAnuncio | null }) {
  if (!resultado?.mensagem) return null;
  return (
    <p role={resultado.sucesso ? "status" : "alert"} className={cn("flex items-start gap-2 rounded-2xl p-4 text-sm", resultado.sucesso ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800")}>
      {resultado.sucesso && <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
      {resultado.mensagem}
    </p>
  );
}

function PainelDono({ item, ativo, aviso, onEditar }: {
  item: DetalheAnuncio;
  ativo: boolean;
  aviso: ResultadoAnuncio | null;
  onEditar: () => void;
}) {
  const router = useRouter();
  const [modo, setModo] = useState<"entregar" | "cancelar" | null>(null);
  const [resultado, setResultado] = useState(aviso);
  const [pendente, iniciar] = useTransition();
  const [interesses, setInteresses] = useState<InteresseAnuncio[] | null>(null);
  const [erroInteresses, setErroInteresses] = useState("");
  const [carregando, iniciarConsulta] = useTransition();

  const consultar = useCallback(() => iniciarConsulta(async () => {
    const resposta = await carregarInteressados(item._id);
    setInteresses(resposta.interesses);
    setErroInteresses(resposta.mensagem ?? "");
  }), [item._id]);

  useEffect(() => { if (ativo) consultar(); }, [ativo, consultar]);

  function enviar(dados: FormData) {
    iniciar(async () => {
      const resposta = await alterarAnuncio({ sucesso: false, mensagem: "" }, dados);
      setResultado(resposta);
      if (!resposta.sucesso) return;
      setModo(null);
      router.refresh();
      consultar();
    });
  }

  const encerrado = item.status === "DOADO" || item.status === "CANCELADO";

  return (
    <section aria-label="Gestão do anúncio" className="space-y-5">
      {ativo && !encerrado && (
        <div className="flex flex-wrap gap-2">
          {item.status === "DISPONIVEL" && <button type="button" className={botaoPrimario} disabled={pendente} onClick={onEditar}><Pencil className="size-4" aria-hidden="true" />Editar anúncio</button>}
          {item.status === "RESERVADO" && <button type="button" className={botaoPrimario} disabled={pendente} onClick={() => setModo("entregar")}><PackageCheck className="size-4" aria-hidden="true" />Confirmar entrega</button>}
          <button type="button" className={cn(botao, "text-red-700 hover:bg-red-50")} disabled={pendente} onClick={() => setModo("cancelar")}><XCircle className="size-4" aria-hidden="true" />Cancelar doação</button>
        </div>
      )}

      {item.status === "AGUARDANDO_CONFIRMACAO" && <p className="flex items-start gap-2 rounded-2xl bg-sky-50 p-4 text-sm text-sky-900"><Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Você confirmou a entrega. Falta o interessado confirmar o recebimento.</p>}
      {item.status === "DOADO" && <p className="flex items-start gap-2 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Doação concluída. Obrigado por doar!</p>}
      {item.status === "CANCELADO" && <p className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">Este anúncio foi cancelado e não aparece mais em Explorar.</p>}
      {!ativo && <p className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">Sua conta precisa estar ativa para editar o anúncio e responder aos interessados.</p>}

      <Mensagem resultado={resultado} />

      {modo && (
        <form action={enviar} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <input type="hidden" name="id" value={item._id} />
          <input type="hidden" name="acao" value={modo} />
          <h3 className="font-semibold text-slate-900">{modo === "entregar" ? "Confirmar entrega" : "Cancelar doação"}</h3>
          <fieldset disabled={pendente} className="space-y-3">
            {modo === "entregar"
              ? <p className="text-sm text-slate-700">Confirme só depois de entregar o item. O interessado ainda confirma o recebimento.</p>
              : <>
                <p className="text-sm text-slate-700">O anúncio sai de Explorar, inclusive se já houver uma reserva.</p>
                <label className={rotulo}>Motivo do cancelamento<textarea name="motivo" required minLength={10} maxLength={2000} rows={3} className={cn(campo, "resize-none")} /></label>
              </>}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={modo === "cancelar" ? cn(botao, "border-red-700 bg-red-700 text-white hover:bg-red-800") : botaoPrimario}>{pendente ? "Salvando…" : "Confirmar"}</button>
              <button type="button" className={botao} onClick={() => setModo(null)}>Voltar</button>
            </div>
          </fieldset>
        </form>
      )}

      {ativo && (
        <section aria-labelledby={`interessados-${item._id}`} className="space-y-3 border-t border-slate-100 pt-5">
          <div className="flex items-center justify-between gap-3">
            <h3 id={`interessados-${item._id}`} className="font-semibold text-slate-950">Interessados</h3>
            {interesses && interesses.length > 0 && <span className="text-sm text-slate-500">{interesses.length}</span>}
          </div>
          {carregando && !interesses && <p role="status" className="text-sm text-slate-500">Carregando interessados…</p>}
          {erroInteresses && (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800">
              {erroInteresses}
              <button type="button" className={botao} disabled={carregando} onClick={consultar}><RotateCw className="size-4" aria-hidden="true" />Tentar de novo</button>
            </div>
          )}
          {!erroInteresses && interesses?.length === 0 && <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">Ninguém manifestou interesse ainda.</p>}
          {!erroInteresses && !!interesses?.length && (
            <ul className="space-y-3">
              {interesses.map((interesse) => {
                const pessoa = interesse.usuario_interessado_id;
                const situacao = STATUS_INTERESSE[interesse.status];
                return (
                  <li key={interesse._id} className="space-y-3 rounded-2xl border border-slate-200 p-4 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/usuarios/${pessoa._id}`} className="font-semibold text-slate-950 underline-offset-4 hover:text-blue-800 hover:underline">{pessoa.nome}</Link>
                        <p className="text-slate-500">{[pessoa.cidade, pessoa.uf].filter(Boolean).join(" / ")}</p>
                      </div>
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", situacao.classe)}>{situacao.nome}</span>
                    </div>
                    {interesse.mensagem_interessado && <p className="break-words rounded-xl bg-slate-50 p-3 text-slate-700">{interesse.mensagem_interessado}</p>}
                    {item.status === "DISPONIVEL" && interesse.status === "PENDENTE" && (
                      <form action={enviar} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={item._id} />
                        <input type="hidden" name="interesseId" value={interesse._id} />
                        <button name="acao" value="aceitar" disabled={pendente} className={botaoPrimario}>Aceitar</button>
                        <button name="acao" value="recusar" disabled={pendente} className={botao}>Recusar</button>
                        <p className="w-full text-xs text-slate-500">Ao aceitar, o item fica reservado e os outros pedidos pendentes são recusados.</p>
                      </form>
                    )}
                    {interesse.status === "ACEITO" && <ContatoWhatsApp telefone={pessoa.telefone} nome={pessoa.nome} item={item.titulo} papel="doador" />}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </section>
  );
}

function EditarAnuncio({ item, fotos, categorias, onFechar }: {
  item: DetalheAnuncio;
  fotos: FotoAnuncio[];
  categorias: CategoriaFeed[];
  onFechar: (resultado?: ResultadoAnuncio) => void;
}) {
  const router = useRouter();
  const [lista, setLista] = useState<FotoEdicao[]>(() => fotos.map((foto, indice) => ({ id: foto.id, url: foto.src ?? "", nome: `Foto ${indice + 1}` })));
  const [local, setLocal] = useState({ uf: item.uf, cidade: item.cidade });
  const [mensagem, setMensagem] = useState("");
  const [pendente, iniciar] = useTransition();
  const seletor = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const categoriaAtual = item.categoria_id;

  // Libera as prévias (blob:) das fotos novas ao sair da edição.
  useEffect(() => {
    const abertas = urls.current;
    return () => abertas.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function escolherFotos(evento: React.ChangeEvent<HTMLInputElement>) {
    const novas = [...(evento.target.files ?? [])];
    evento.target.value = "";
    if (novas.length === 0) return;
    try {
      validarFotos(novas, MAX_FOTOS - lista.length);
    } catch (erro) {
      setMensagem((erro as Error).message);
      return;
    }
    setMensagem("");
    setLista((atuais) => [...atuais, ...novas.map((arquivo) => {
      const url = URL.createObjectURL(arquivo);
      urls.current.add(url);
      return { id: `nova-${crypto.randomUUID()}`, url, nome: arquivo.name, arquivo };
    })]);
  }

  function removerFoto(id: string) {
    setLista((atuais) => atuais.filter((foto) => {
      if (foto.id !== id) return true;
      if (foto.arquivo) {
        URL.revokeObjectURL(foto.url);
        urls.current.delete(foto.url);
      }
      return false;
    }));
  }

  // Informações primeiro; depois remoções, envios e, por último, a ordem final das fotos.
  function salvar(dados: FormData) {
    iniciar(async () => {
      setMensagem("");
      // Categoria inalterada não viaja: a atual pode ter sido desativada depois da publicação.
      if (dados.get("categoria_id") === categoriaAtual?._id) dados.delete("categoria_id");
      const info = await alterarAnuncio({ sucesso: false, mensagem: "" }, dados);
      if (!info.sucesso) {
        setMensagem(info.mensagem);
        return;
      }
      const parar = (motivo: string) => {
        setMensagem(`As informações foram salvas, mas ${motivo}`);
        router.refresh();
      };

      const mantidas = new Set(lista.filter((foto) => !foto.arquivo).map((foto) => foto.id));
      for (const foto of fotos) {
        if (mantidas.has(foto.id)) continue;
        const resposta = await removerFotoAnuncio(item._id, foto.id);
        if (!resposta.sucesso) return parar(`uma foto não pôde ser removida: ${resposta.mensagem}`);
      }

      const conhecidas = new Set(mantidas);
      const ordemServidor = fotos.map((foto) => foto.id).filter((id) => mantidas.has(id));
      const idServidor = new Map<string, string>();
      for (const foto of lista) {
        if (!foto.arquivo) continue;
        try {
          const corpo = new FormData();
          corpo.append("fotos", foto.arquivo);
          const resposta = await fetch(`/api/doacoes/${item._id}/fotos`, { method: "POST", body: corpo, signal: AbortSignal.timeout(35000) });
          const json = await resposta.json() as { mensagem?: string; fotos?: { _id: string }[] };
          if (!resposta.ok) return parar(`a foto ${foto.nome} não foi enviada: ${json.mensagem ?? "tente de novo."}`);
          const nova = json.fotos?.find((registro) => !conhecidas.has(registro._id));
          if (nova) {
            conhecidas.add(nova._id);
            ordemServidor.push(nova._id);
            idServidor.set(foto.id, nova._id);
          }
        } catch {
          return parar(`o envio da foto ${foto.nome} não foi confirmado. Confira as fotos antes de enviar de novo.`);
        }
      }

      const ordem = lista.map((foto) => foto.arquivo ? idServidor.get(foto.id) : foto.id).filter((id): id is string => !!id);
      if (ordem.length > 1 && ordem.join() !== ordemServidor.join()) {
        const resposta = await ordenarFotosAnuncio(item._id, ordem);
        if (!resposta.sucesso) return parar(`a nova ordem das fotos não foi salva: ${resposta.mensagem}`);
      }

      router.refresh();
      onFechar({ sucesso: true, mensagem: "Anúncio atualizado." });
    });
  }

  return (
    <form action={salvar} className="grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <input type="hidden" name="id" value={item._id} />
      <input type="hidden" name="acao" value="editar" />

      <div className="space-y-3 bg-slate-50 p-5 sm:p-8">
        <div>
          <h3 className="font-semibold text-slate-950">Fotos</h3>
          <p className="text-sm text-slate-500">Até {MAX_FOTOS} fotos, JPEG, PNG ou WebP, de até 4 MB.</p>
        </div>
        <input ref={seletor} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={escolherFotos} className="sr-only" tabIndex={-1} aria-hidden="true" />
        <OrdenarFotos
          fotos={lista}
          maximo={MAX_FOTOS}
          desabilitado={pendente}
          onOrdenar={(ordem) => setLista(ordem as FotoEdicao[])}
          onRemover={removerFoto}
          onAdicionar={() => seletor.current?.click()}
        />
      </div>

      <fieldset disabled={pendente} className="flex min-w-0 flex-col gap-4 p-5 sm:p-8 lg:pr-20">
        <legend className="sr-only">Informações do anúncio</legend>
        <p className="pr-12 text-sm font-semibold uppercase tracking-wide text-blue-800 lg:pr-0">Editando anúncio</p>
        <label className={rotulo}>Título<input name="titulo" defaultValue={item.titulo} required minLength={3} maxLength={100} className={campo} /></label>
        <label className={rotulo}>Descrição<textarea name="descricao" defaultValue={item.descricao} required minLength={10} maxLength={2000} rows={5} className={cn(campo, "resize-y")} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={rotulo}>Categoria
            <select name="categoria_id" defaultValue={categoriaAtual?._id ?? ""} required className={campo}>
              <option value="" disabled>Selecione</option>
              {categoriaAtual && !categorias.some((categoria) => categoria._id === categoriaAtual._id) && <option value={categoriaAtual._id}>{categoriaAtual.nome}</option>}
              {categorias.map((categoria) => <option key={categoria._id} value={categoria._id}>{categoria.nome}</option>)}
            </select>
          </label>
          <label className={rotulo}>Condição
            <select name="condicao_item" defaultValue={item.condicao_item} className={campo}>
              {Object.entries(CONDICOES).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-[7rem_1fr]">
          <div>
            <label htmlFor={`editar-uf-${item._id}`} className={rotulo}>UF</label>
            <div className="mt-1.5"><UfSelect id={`editar-uf-${item._id}`} value={local.uf} onValueChange={(uf) => setLocal((atual) => ({ uf, cidade: atual.uf === uf ? atual.cidade : "" }))} placeholder="UF" dataTest="editarAnuncioUf" /></div>
            <input type="hidden" name="uf" value={local.uf} />
          </div>
          <div>
            <label htmlFor={`editar-cidade-${item._id}`} className={rotulo}>Cidade</label>
            <div className="mt-1.5"><CidadeSelect id={`editar-cidade-${item._id}`} uf={local.uf} value={local.cidade} onValueChange={(cidade) => setLocal((atual) => ({ ...atual, cidade }))} dataTest="editarAnuncioCidade" /></div>
            <input type="hidden" name="cidade" value={local.cidade} />
          </div>
        </div>
        <label className={rotulo}>Bairro <span className="font-normal text-slate-500">(opcional)</span><input name="bairro" defaultValue={item.bairro ?? ""} maxLength={100} className={campo} /></label>
        <label className={rotulo}>Condições da doação <span className="font-normal text-slate-500">(opcional)</span><textarea name="condicoes_doacao" defaultValue={item.condicoes_doacao ?? ""} maxLength={500} rows={3} className={cn(campo, "resize-y")} /></label>

        {mensagem && <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{mensagem}</p>}

        <div className="mt-auto flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className={botao} onClick={() => onFechar()}>Descartar alterações</button>
          <button type="submit" className={botaoPrimario}>{pendente ? "Salvando…" : "Salvar anúncio"}</button>
        </div>
      </fieldset>
    </form>
  );
}
