// Lembra quem já viu cada anúncio na última meia hora, para F5 e consultas repetidas não inflarem a contagem.
// shortcut: memória do processo (uma instância da API hoje); com réplicas, mover para Redis ou tabela.
const JANELA_MS = 30 * 60 * 1000;
const LIMITE = 10_000;
const vistas = new Map();

export function registrarVisualizacao(chave, agora = Date.now()) {
  const anterior = vistas.get(chave);
  if (anterior !== undefined && agora - anterior < JANELA_MS) return false;
  // Reinsere no fim: a ordem do Map vira a ordem de expiração e o mais antigo sai primeiro.
  vistas.delete(chave);
  vistas.set(chave, agora);
  if (vistas.size > LIMITE) vistas.delete(vistas.keys().next().value);
  return true;
}

export function limparVisualizacoesRecentes() {
  vistas.clear();
}
