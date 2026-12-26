// src/middlewares/AuthMiddleware.js
import { auth } from "../config/betterAuth.js";
import UsuarioRepository from "../repositories/UsuarioRepository.js";
import { createAuthMiddleware } from "./createAuthMiddleware.js";
import { criarAutenticacaoOpcional } from "./autenticacaoOpcional.js";

const usuarioRepository = new UsuarioRepository();

const AuthMiddleware = createAuthMiddleware({
  authClient: auth,
  usuarioRepository,
  requireActive: true,
});

const SessionAuthMiddleware = createAuthMiddleware({
  authClient: auth,
  usuarioRepository,
  requireActive: false,
});

const AutenticacaoOpcional = criarAutenticacaoOpcional(SessionAuthMiddleware);

export { SessionAuthMiddleware, AutenticacaoOpcional };
export default AuthMiddleware;
