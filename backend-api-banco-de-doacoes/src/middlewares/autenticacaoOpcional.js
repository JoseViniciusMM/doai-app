// Rotas públicas que mudam com a sessão: sem token, ou com token inválido, segue como visitante.
export const criarAutenticacaoOpcional = (sessionAuth) => (req, res, next) => {
  if (!req.headers.authorization) return next();
  return sessionAuth(req, res, () => next());
};
