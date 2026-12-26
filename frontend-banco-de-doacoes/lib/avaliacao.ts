// "hoje", "há 1 dia", "há 12 dias": a mesma leitura em Minhas avaliações e no perfil público.
export function tempoDesde(data: string) {
  const dias = Math.max(0, Math.floor((Date.now() - new Date(data).getTime()) / 86400000));
  return dias === 0 ? "hoje" : `há ${dias} ${dias === 1 ? "dia" : "dias"}`;
}
