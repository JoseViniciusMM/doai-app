"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bug, CheckCircle2, ImagePlus, LogIn, Send, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CATEGORIAS_REPORTE } from "@/lib/reportes";

const campo = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-950 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:opacity-60";
const MAX_FOTOS = 3;
const MAX_FOTO = 4 * 1024 * 1024;
const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];

/** `login`: visitante; `cadastro`: conta com cadastro incompleto. Relatar exige conta. */
export type AcessoRelato = "ok" | "login" | "cadastro";

// Botão "Relatar um problema" da Central de Ajuda: abre o formulário num popup.
// O relato cai direto no painel do administrador (Problemas).
export function RelatarProblema({ acesso, emailConta, className }: { acesso: AcessoRelato; emailConta?: string; className?: string }) {
  const [aberto, setAberto] = useState(false);
  // Cada abertura monta um formulário novo (limpo, sem a confirmação anterior).
  const [abertura, setAbertura] = useState(0);

  if (acesso !== "ok") {
    const [href, rotulo] = acesso === "login"
      ? ["/login?redirect=%2Fajuda", "Entrar para relatar um problema"]
      : ["/cadastro?origem=google", "Conclua o cadastro para relatar"];
    return (
      <Link href={href} className={className}>
        <LogIn className="size-4" aria-hidden="true" />
        {rotulo}
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setAbertura((n) => n + 1); setAberto(true); }}
        className={className}
      >
        <Bug className="size-4" aria-hidden="true" />
        Relatar um problema
      </button>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="border-b border-slate-100">
            <DialogTitle className="flex items-center gap-2">
              <Bug className="size-5 text-amber-700" aria-hidden="true" />
              Relatar um problema
            </DialogTitle>
            <DialogDescription>Conte o que aconteceu. O relato vai direto para a equipe que cuida da Doaí.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {aberto && <FormularioRelato key={abertura} emailConta={emailConta} onFechar={() => setAberto(false)} onOutro={() => setAbertura((n) => n + 1)} />}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

type Foto = { arquivo: File; url: string };

function FormularioRelato({ emailConta, onFechar, onOutro }: { emailConta?: string; onFechar: () => void; onOutro: () => void }) {
  const [estado, setEstado] = useState<{ sucesso?: boolean; mensagem?: string }>({});
  const [pendente, setPendente] = useState(false);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const seletor = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  // Libera as prévias ao fechar o formulário.
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function adicionarFotos(lista: FileList | null) {
    if (!lista) return;
    const novas = [...lista];
    if (novas.some((foto) => !TIPOS_FOTO.includes(foto.type) || foto.size > MAX_FOTO)) {
      setEstado({ mensagem: "Use fotos JPEG, PNG ou WebP de até 4 MB cada." });
    } else if (fotos.length + novas.length > MAX_FOTOS) {
      setEstado({ mensagem: `Anexe até ${MAX_FOTOS} fotos.` });
    } else {
      const prontas = novas.map((arquivo) => ({ arquivo, url: URL.createObjectURL(arquivo) }));
      urls.current.push(...prontas.map((foto) => foto.url));
      setFotos((atuais) => [...atuais, ...prontas]);
      setEstado({});
    }
    if (seletor.current) seletor.current.value = "";
  }

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    dados.set("navegador", navigator.userAgent);
    for (const foto of fotos) dados.append("fotos", foto.arquivo, foto.arquivo.name);
    setPendente(true);
    try {
      const resposta = await fetch("/api/reportes", { method: "POST", body: dados });
      const json = await resposta.json().catch(() => ({}));
      setEstado(resposta.ok
        ? { sucesso: true, mensagem: json.mensagem }
        : { mensagem: json.mensagem || "Não foi possível enviar agora. Tente novamente em instantes." });
    } catch {
      setEstado({ mensagem: "Não foi possível enviar agora. Confira sua conexão e tente novamente." });
    } finally {
      setPendente(false);
    }
  }

  if (estado.sucesso) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-6 text-center text-sm text-slate-800">
        <CheckCircle2 className="size-10 text-emerald-600" aria-hidden="true" />
        <p className="max-w-sm text-base font-semibold">{estado.mensagem}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onFechar} className="inline-flex min-h-10 items-center rounded-xl bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">Fechar</button>
          <button type="button" onClick={onOutro} className="inline-flex min-h-10 items-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">Relatar outro problema</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="grid gap-4 sm:grid-cols-2" aria-busy={pendente}>
      <label className="text-sm font-semibold text-slate-800">
        Tipo do problema
        <select name="categoria" required defaultValue="" disabled={pendente} className={campo}>
          <option value="" disabled>Selecione</option>
          {Object.entries(CATEGORIAS_REPORTE).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
        </select>
      </label>
      <label className="text-sm font-semibold text-slate-800">
        Onde aconteceu? <span className="font-normal text-slate-500">(opcional)</span>
        <input name="pagina" maxLength={300} placeholder="Ex.: tela de nova doação" disabled={pendente} className={campo} />
      </label>
      <label className="text-sm font-semibold text-slate-800 sm:col-span-2">
        O que aconteceu?
        <textarea name="descricao" required minLength={10} maxLength={2000} rows={4} placeholder="Descreva o problema e o que você esperava que acontecesse." disabled={pendente} className={campo} />
      </label>
      <label className="text-sm font-semibold text-slate-800 sm:col-span-2">
        Como chegar no problema? <span className="font-normal text-slate-500">(opcional)</span>
        <textarea name="passos" maxLength={2000} rows={3} placeholder={"1. Abri…\n2. Cliquei em…\n3. Apareceu…"} disabled={pendente} className={campo} />
      </label>

      <fieldset className="sm:col-span-2" disabled={pendente}>
        <legend className="text-sm font-semibold text-slate-800">
          Fotos ou prints <span className="font-normal text-slate-500">(opcional, até {MAX_FOTOS})</span>
        </legend>
        <div className="mt-1.5 flex flex-wrap gap-3">
          {fotos.map((foto, indice) => (
            <div key={foto.url} className="relative size-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) */}
              <img src={foto.url} alt={`Foto ${indice + 1} do relato`} className="size-full object-cover" />
              <button
                type="button"
                onClick={() => setFotos((atuais) => atuais.filter((atual) => atual.url !== foto.url))}
                aria-label={`Remover foto ${indice + 1}`}
                className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-white hover:text-red-700"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
          {fotos.length < MAX_FOTOS && (
            <label className="grid size-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-slate-300 text-slate-500 transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-800 has-focus-visible:outline-2 has-focus-visible:outline-blue-800">
              <span className="flex flex-col items-center gap-1 text-xs font-medium">
                <ImagePlus className="size-6" aria-hidden="true" />
                Adicionar
              </span>
              <input ref={seletor} type="file" accept={TIPOS_FOTO.join(",")} multiple className="sr-only" aria-label="Adicionar fotos ao relato" onChange={(evento) => adicionarFotos(evento.currentTarget.files)} />
            </label>
          )}
        </div>
        <p className="mt-1.5 text-xs text-slate-500">JPEG, PNG ou WebP de até 4 MB. Evite fotos com documentos ou dados pessoais.</p>
      </fieldset>

      <label className="text-sm font-semibold text-slate-800 sm:col-span-2">
        E-mail para retorno <span className="font-normal text-slate-500">(opcional)</span>
        <input name="email_contato" type="email" maxLength={254} defaultValue={emailConta} placeholder="seu@email.com" disabled={pendente} className={campo} />
      </label>
      {estado.mensagem && <p role="alert" className="text-sm font-medium text-red-700 sm:col-span-2">{estado.mensagem}</p>}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pendente} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:opacity-60">
          <Send className="size-4" aria-hidden="true" />
          {pendente ? "Enviando…" : "Enviar relato"}
        </button>
        <p className="text-xs text-slate-600">Também enviamos o navegador usado, para ajudar a reproduzir o problema.</p>
      </div>
    </form>
  );
}
