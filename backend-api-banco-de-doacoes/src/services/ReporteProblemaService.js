import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import ReporteProblemaRepository from "../repositories/ReporteProblemaRepository.js";
import { lerConfiguracaoS3 } from "../config/storage.js";
import { uploadsRoot } from "../config/uploads.js";
import { CustomError } from "../utils/helpers/index.js";
import { canonicalItemImage } from "../utils/itemImage.js";
import logger from "../utils/logger.js";

export class ReporteProblemaService {
    constructor(repository, diretorio = path.join(uploadsRoot, "reportes")) {
        this.repository = repository;
        this.diretorio = diretorio;
        this._s3Client = null;
    }

    criar = async (dados, usuarioId, arquivos = []) => {
        if (arquivos.length > 3) throw new CustomError({ statusCode: 400, customMessage: "Envie no máximo 3 fotos." });
        // Valida e reencoda todas as fotos antes de gravar qualquer arquivo público.
        const imagens = [];
        for (const arquivo of arquivos) imagens.push(await canonicalItemImage(arquivo));
        const { urls, desfazer } = await this.gravarFotos(imagens);
        try {
            const reporte = await this.repository.criar({ ...dados, usuario_id: usuarioId, fotos: urls });
            return { _id: reporte._id ?? reporte.id, status: reporte.status };
        } catch (erro) {
            await desfazer();
            throw erro;
        }
    }

    async gravarFotos(imagens) {
        const nomes = imagens.map((imagem) => `${crypto.randomBytes(16).toString("hex")}.${imagem.extension}`);
        const config = imagens.length ? lerConfiguracaoS3() : null;
        if (config) {
            this._s3Client ??= new S3Client(config.cliente);
            const chaves = [];
            const desfazer = () => Promise.all(chaves.map((Key) => this._s3Client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key }))
                .catch((erro) => logger.warn("Falha ao remover foto de relato do S3.", { key: Key, error: erro?.message ?? String(erro) }))));
            try {
                for (const [indice, imagem] of imagens.entries()) {
                    const Key = `reportes/${nomes[indice]}`;
                    await this._s3Client.send(new PutObjectCommand({ Bucket: config.bucket, Key, Body: imagem.buffer, ContentType: imagem.mimetype }));
                    chaves.push(Key);
                }
            } catch (erro) {
                await desfazer();
                throw erro;
            }
            return { urls: chaves.map((chave) => `${config.publicUrl.replace(/\/+$/, "")}/${chave}`), desfazer };
        }

        const caminhos = [];
        const desfazer = () => Promise.all(caminhos.map((caminho) => fs.unlink(caminho).catch(() => {})));
        try {
            if (imagens.length) await fs.mkdir(this.diretorio, { recursive: true });
            for (const [indice, imagem] of imagens.entries()) {
                const caminho = path.join(this.diretorio, nomes[indice]);
                await fs.writeFile(caminho, imagem.buffer, { flag: "wx" });
                caminhos.push(caminho);
            }
        } catch (erro) {
            await desfazer();
            throw erro;
        }
        return { urls: nomes.map((nome) => `/uploads/reportes/${nome}`), desfazer };
    }

    listar = async (filtros) => {
        const [lista, contagem] = await Promise.all([
            this.repository.listar(filtros),
            this.repository.contarPorStatus(),
        ]);
        const porStatus = Object.fromEntries(contagem.map((linha) => [linha.status, linha._count._all]));
        return { ...lista, por_status: porStatus };
    }

    atualizar = async (id, dados) => {
        const atualizado = await this.repository.atualizar(id, dados);
        if (!atualizado) throw new CustomError({ statusCode: 404, customMessage: "Reporte não encontrado." });
        return atualizado;
    }
}

export default new ReporteProblemaService(ReporteProblemaRepository);
