import express from "express";
import ReporteProblemaController from "../controllers/ReporteProblemaController.js";
import AuthMiddleware from "../middlewares/AuthMiddleware.js";
import authorize from "../middlewares/authorize.js";
import EnsureCompleteRegistrationMiddleware from "../middlewares/EnsureCompleteRegistrationMiddleware.js";
import { reporteLimiter } from "../middlewares/rateLimiters.js";
import { uploadFotosReporte } from "../middlewares/uploadMiddleware.js";
import { validate } from "../middlewares/validateMiddleware.js";
import { asyncWrapper } from "../utils/helpers/index.js";
import { atualizarReporteSchema, criarReporteSchema, reporteIdSchema, reporteQuerySchema } from "../utils/validators/schemas/zod/ReporteSchema.js";

const router = express.Router();
const adminOnly = [AuthMiddleware, EnsureCompleteRegistrationMiddleware, authorize("ADMINISTRADOR")];

// Relatar um problema exige conta: o relato fica ligado a quem o enviou.
const usuarioCadastrado = [AuthMiddleware, EnsureCompleteRegistrationMiddleware];

router
    .post("/reportes", reporteLimiter, ...usuarioCadastrado, uploadFotosReporte.array("fotos", 3), validate(criarReporteSchema, "body"), asyncWrapper(ReporteProblemaController.criar))
    .get("/admin/reportes", ...adminOnly, validate(reporteQuerySchema, "query"), asyncWrapper(ReporteProblemaController.listar))
    .patch("/admin/reportes/:id", ...adminOnly, validate(reporteIdSchema, "params"), validate(atualizarReporteSchema, "body"), asyncWrapper(ReporteProblemaController.atualizar));

export default router;
