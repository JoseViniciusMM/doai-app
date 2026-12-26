import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  aplicarMigracoes,
  calcularChecksum,
  extrairSchema,
  listarMigracoes,
} from "./aplicar-migrations.mjs";

function criarDirTemp() {
  return mkdtempSync(path.join(os.tmpdir(), "doai-mig-"));
}

function escreverMigration(baseDir, nome, sql) {
  const pasta = path.join(baseDir, nome);
  mkdirSync(pasta, { recursive: true });
  writeFileSync(path.join(pasta, "migration.sql"), sql, "utf8");
}

function criarMockClient({ linhasExistentes = [], falharEm = null } = {}) {
  const chamadas = [];
  const client = {
    chamadas,
    async query(sql, params) {
      chamadas.push({ sql: String(sql).trim(), params });
      if (String(sql).includes('SELECT migration_name, finished_at, rolled_back_at FROM "_prisma_migrations"')) {
        return { rows: linhasExistentes };
      }
      if (falharEm && String(sql).includes(falharEm)) {
        throw new Error("erro SQL simulado");
      }
      return { rows: [] };
    },
  };
  return client;
}

test("extrairSchema lê o schema válido e rejeita identificador inválido", () => {
  assert.equal(extrairSchema("postgresql://user:pass@host:5432/db"), "public");
  assert.equal(extrairSchema("postgresql://user:pass@host:5432/db?schema=doai_prod"), "doai_prod");
  assert.throws(() => extrairSchema("postgresql://user:pass@host:5432/db?schema=bad;drop"), /Schema inválido/);
});

test("listarMigracoes ordena lexicograficamente e ignora pastas sem migration.sql", () => {
  const dir = criarDirTemp();
  try {
    escreverMigration(dir, "20261202_segunda", "SELECT 2;");
    escreverMigration(dir, "20261201_primeira", "SELECT 1;");
    mkdirSync(path.join(dir, "sem_sql"), { recursive: true });

    assert.deepEqual(listarMigracoes(dir), ["20261201_primeira", "20261202_segunda"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("aplicarMigracoes aplica apenas pendentes em ordem com checksum SHA-256 e lock", async () => {
  const dir = criarDirTemp();
  try {
    const sql2 = 'ALTER TABLE "ReporteProblema" ADD COLUMN "fotos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];';
    escreverMigration(dir, "20260818_init", "CREATE TABLE x (id INT);");
    escreverMigration(dir, "20261207_fotos", sql2);

    const client = criarMockClient({
      linhasExistentes: [
        { migration_name: "20260818_init", finished_at: new Date(), rolled_back_at: null },
      ],
    });

    const mensagens = [];
    const res = await aplicarMigracoes({
      client,
      migrationsDir: dir,
      log: (m) => mensagens.push(m),
    });

    assert.deepEqual(res, { aplicadas: ["20261207_fotos"], ignoradas: 1 });
    assert.ok(client.chamadas[0].sql.startsWith("SELECT pg_advisory_lock("));
    assert.ok(client.chamadas.some((c) => c.sql === "BEGIN"));
    assert.ok(client.chamadas.some((c) => c.sql === sql2));
    const insert = client.chamadas.find((c) => c.sql.startsWith('INSERT INTO "_prisma_migrations"'));
    assert.ok(insert);
    assert.equal(insert.params[1], calcularChecksum(Buffer.from(sql2, "utf8")));
    assert.equal(insert.params[2], "20261207_fotos");
    assert.ok(client.chamadas.some((c) => c.sql === "COMMIT"));
    assert.ok(client.chamadas.at(-1).sql.startsWith("SELECT pg_advisory_unlock("));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("aplicarMigracoes é idempotente quando todas já foram aplicadas", async () => {
  const dir = criarDirTemp();
  try {
    escreverMigration(dir, "20260818_init", "SELECT 1;");
    const client = criarMockClient({
      linhasExistentes: [
        { migration_name: "20260818_init", finished_at: new Date(), rolled_back_at: null },
      ],
    });

    const res = await aplicarMigracoes({ client, migrationsDir: dir, log: () => {} });
    assert.deepEqual(res, { aplicadas: [], ignoradas: 1 });
    assert.equal(client.chamadas.some((c) => c.sql === "BEGIN"), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("aplicarMigracoes aborta se houver migration inacabada em _prisma_migrations", async () => {
  const dir = criarDirTemp();
  try {
    escreverMigration(dir, "20260818_init", "SELECT 1;");
    const client = criarMockClient({
      linhasExistentes: [
        { migration_name: "20260818_init", finished_at: null, rolled_back_at: null },
      ],
    });

    await assert.rejects(
      () => aplicarMigracoes({ client, migrationsDir: dir, log: () => {} }),
      /migrations inacabadas.*20260818_init/,
    );
    assert.ok(client.chamadas.at(-1).sql.startsWith("SELECT pg_advisory_unlock("));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("aplicarMigracoes executa ROLLBACK e libera advisory lock quando falha o SQL", async () => {
  const dir = criarDirTemp();
  try {
    escreverMigration(dir, "20261207_falha", "SELECT FALHA_AQUI;");
    const client = criarMockClient({ falharEm: "FALHA_AQUI" });

    await assert.rejects(
      () => aplicarMigracoes({ client, migrationsDir: dir, log: () => {} }),
      /Falha ao aplicar migration 20261207_falha: erro SQL simulado/,
    );
    assert.ok(client.chamadas.some((c) => c.sql === "ROLLBACK"));
    assert.ok(client.chamadas.at(-1).sql.startsWith("SELECT pg_advisory_unlock("));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
