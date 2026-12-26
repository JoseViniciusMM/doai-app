import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, jest, test } from "@jest/globals";

jest.mock("../../config/storage.js", () => ({ lerConfiguracaoS3: () => null }));
import { ReporteProblemaService } from "../../services/ReporteProblemaService.js";

const png = async () => ({
  buffer: await sharp({ create: { width: 8, height: 8, channels: 3, background: "#3366ff" } }).png().toBuffer(),
  mimetype: "image/png",
  originalname: "tela.png",
});
const dados = { categoria: "ERRO_TELA", descricao: "O botão de publicar não responde." };

describe("ReporteProblemaService.criar", () => {
  let dir;
  let repository;
  let service;

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "reportes-"));
    repository = { criar: jest.fn(async (d) => ({ id: "r1", status: "NOVO", ...d })) };
    service = new ReporteProblemaService(repository, dir);
  });
  afterEach(() => fs.rm(dir, { recursive: true, force: true }));

  test("grava as fotos e guarda as URLs no relato", async () => {
    await service.criar(dados, "u1", [await png()]);
    const { fotos } = repository.criar.mock.calls[0][0];
    expect(fotos).toEqual([expect.stringMatching(/^\/uploads\/reportes\/[0-9a-f]{32}\.(png|webp|jpe?g)$/)]);
    expect(await fs.readdir(dir)).toHaveLength(1);
  });

  test("remove as fotos gravadas quando o banco falha", async () => {
    repository.criar.mockRejectedValue(new Error("banco fora"));
    await expect(service.criar(dados, "u1", [await png()])).rejects.toThrow("banco fora");
    expect(await fs.readdir(dir)).toHaveLength(0);
  });

  test("recusa conteúdo que não é imagem sem gravar nada", async () => {
    const falso = { buffer: Buffer.from("não é imagem"), mimetype: "image/png", originalname: "x.png" };
    await expect(service.criar(dados, "u1", [falso])).rejects.toMatchObject({ statusCode: 400 });
    expect(repository.criar).not.toHaveBeenCalled();
    expect(await fs.readdir(dir)).toHaveLength(0);
  });
});
