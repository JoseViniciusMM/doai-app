export type AlvoAuditoria = {
  _id?: string; nome?: string; titulo?: string; motivo?: string; email?: string; status?: string; tipo_alvo?: string;
  foto_perfil?: string | null; fotos?: { url: string; ordem: number }[];
};
export type AdminAuditoria = {
  _id: string;
  administrador_id: { _id?: string; nome?: string; email?: string; foto_perfil?: string | null } | string | null;
  tipo_acao: string;
  tipo_alvo: string;
  alvo_id: AlvoAuditoria | string | null;
  alvo_model: string | null;
  justificativa: string | null;
  suspensao_ate: string | null;
  resultado_denuncia: string | null;
  resposta_administrativa: string | null;
  acao_tomada: string | null;
  data_acao: string;
};
