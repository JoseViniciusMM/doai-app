import { createHash, randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Client } from "pg";

const ADVISORY_LOCK_KEY = 728194650312;
const SCHEMA_VALIDO = /^[A-Za-z_][A-Za-z0-9_]*$/;

const SQL_CRIAR_TABELA_MIGRATIONS = `
CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
  "id"                  VARCHAR(36) PRIMARY KEY NOT NULL,
  "checksum"            VARCHAR(64) NOT NULL,
  "finished_at"         TIMESTAMPTZ,
  "migration_name"      VARCHAR(255) NOT NULL,
  "logs"                TEXT,
  "rolled_back_at"      TIMESTAMPTZ,
  "started_at"          TIMESTAMPTZ NOT NULL DEFAULT now(),
  "applied_steps_count" INTEGER NOT NULL DEFAULT 0
);`;

/**
 * Lista os diretórios de migration ordenados lexicograficamente que contêm `migration.sql`.
 * @param {string} dir
 * @returns {string[]}
 */
export function listarMigracoes(dir) {
  if (!existsSync(dir)) {
    throw new Error(`Diretório de migrations não encontrado: ${dir}`);
  }
  return readdirSync(dir, { withFileTypes: true })
    .filter((entrada) => entrada.isDirectory() && existsSync(path.join(dir, entrada.name, "migration.sql")))
    .map((entrada) => entrada.name)
    .sort((a, b) => a.localeCompare(b, "en"));
}

/**
 * Calcula o checksum SHA-256 hexadecimal exatamente sobre os bytes do arquivo `migration.sql`.
 * @param {Buffer|string} conteudo
 * @returns {string}
 */
export function calcularChecksum(conteudo) {
  return createHash("sha256").update(conteudo).digest("hex");
}

/**
 * Extrai e valida o parâmetro `schema` da `DATABASE_URL` (padrão `public`).
 * @param {string} databaseUrl
 * @returns {string}
 */
export function extrairSchema(databaseUrl) {
  const url = new URL(databaseUrl);
  const schema = url.searchParams.get("schema");
  if (!schema) return "public";
  if (!SCHEMA_VALIDO.test(schema)) {
    throw new Error(`Schema inválido na DATABASE_URL: "${schema}"`);
  }
  return schema;
}

/**
 * Aplica migrations pendentes no PostgreSQL de forma compatível com `_prisma_migrations`.
 * @param {object} opcoes
 * @param {{ query: Function }} opcoes.client
 * @param {string} opcoes.migrationsDir
 * @param {string} [opcoes.schema]
 * @param {(msg: string) => void} [opcoes.log]
 * @returns {Promise<{ aplicadas: string[]; ignoradas: number }>}
 */
export async function aplicarMigracoes({
  client,
  migrationsDir,
  schema = "public",
  log = (msg) => console.log(msg),
}) {
  if (!SCHEMA_VALIDO.test(schema)) {
    throw new Error(`Schema inválido: "${schema}"`);
  }

  const disponiveis = listarMigracoes(migrationsDir);
  const aplicadas = [];
  let lockAdquirido = false;

  await client.query(`SELECT pg_advisory_lock(${ADVISORY_LOCK_KEY})`);
  lockAdquirido = true;

  try {
    if (schema !== "public") {
      await client.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);
      await client.query(`SET search_path TO "${schema}"`);
    }

    await client.query(SQL_CRIAR_TABELA_MIGRATIONS);

    const { rows } = await client.query(
      'SELECT migration_name, finished_at, rolled_back_at FROM "_prisma_migrations"',
    );

    const inacabadas = rows
      .filter((linha) => linha.finished_at === null && linha.rolled_back_at === null)
      .map((linha) => linha.migration_name);

    if (inacabadas.length > 0) {
      throw new Error(
        `Existem migrations inacabadas em "_prisma_migrations": ${inacabadas.join(", ")}. Resolva antes de subir a API.`,
      );
    }

    const jaAplicadas = new Set(
      rows
        .filter((linha) => linha.finished_at !== null && linha.rolled_back_at === null)
        .map((linha) => linha.migration_name),
    );

    const pendentes = disponiveis.filter((nome) => !jaAplicadas.has(nome));
    if (pendentes.length === 0) {
      log(`Nenhuma migration pendente (${disponiveis.length} verificadas).`);
      return { aplicadas: [], ignoradas: disponiveis.length };
    }

    for (const nome of pendentes) {
      const arquivo = path.join(migrationsDir, nome, "migration.sql");
      const bytes = readFileSync(arquivo);
      const checksum = calcularChecksum(bytes);
      const sql = bytes.toString("utf8");

      log(`Aplicando migration ${nome}...`);
      await client.query("BEGIN");
      try {
        if (sql.trim().length > 0) {
          await client.query(sql);
        }
        await client.query(
          `INSERT INTO "_prisma_migrations"
            ("id", "checksum", "finished_at", "migration_name", "logs", "rolled_back_at", "started_at", "applied_steps_count")
           VALUES ($1, $2, now(), $3, NULL, NULL, now(), 1)`,
          [randomUUID(), checksum, nome],
        );
        await client.query("COMMIT");
        aplicadas.push(nome);
      } catch (erro) {
        try {
          await client.query("ROLLBACK");
        } catch {
          // Mantém o erro original da migration como causa principal.
        }
        throw new Error(`Falha ao aplicar migration ${nome}: ${erro.message}`, { cause: erro });
      }
    }

    log(`Migrations aplicadas: ${aplicadas.length}.`);
    return { aplicadas, ignoradas: disponiveis.length - aplicadas.length };
  } finally {
    if (lockAdquirido) {
      try {
        await client.query(`SELECT pg_advisory_unlock(${ADVISORY_LOCK_KEY})`);
      } catch {
        // Conexão pode ter sido encerrada em caso de falha de rede.
      }
    }
  }
}

async function executarCli() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Defina DATABASE_URL para executar as migrations.");
  }

  const schema = extrairSchema(databaseUrl);
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const migrationsDir = path.join(raiz, "prisma", "migrations");

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await aplicarMigracoes({ client, migrationsDir, schema });
  } finally {
    await client.end();
  }
}

const ehPrincipal =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (ehPrincipal) {
  executarCli().catch((erro) => {
    console.error(erro.message);
    process.exit(1);
  });
}
