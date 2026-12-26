#!/usr/bin/env bash
set -euo pipefail

mkdir -p cypress/ci-logs

api_pid=""
front_pid=""
fixture_pid=""
erros_pid=""

encerrar() {
  for pid in "${erros_pid:-}" "${front_pid:-}" "${fixture_pid:-}" "${api_pid:-}"; do
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
    fi
  done
}
trap encerrar EXIT

aguardar_http() {
  local tentativas="$1"
  shift
  node - "$tentativas" "$@" <<'NODE'
const http = require("node:http");
const maxTentativas = Number(process.argv[2]);
const urls = process.argv.slice(3);

(async () => {
  for (const url of urls) {
    let ok = false;
    let ultimoErro = "sem resposta";
    for (let i = 0; i < maxTentativas; i += 1) {
      ok = await new Promise((resolve) => {
        const req = http.get(url, (res) => {
          ultimoErro = `HTTP ${res.statusCode}`;
          res.resume();
          resolve(res.statusCode >= 200 && res.statusCode < 500);
        });
        req.on("error", (err) => {
          ultimoErro = err.code || err.message || "erro";
          resolve(false);
        });
        req.setTimeout(5000, () => {
          ultimoErro = "timeout";
          req.destroy();
        });
      });
      if (ok) break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (!ok) {
      throw new Error(`Serviço não respondeu a tempo em ${url} (último resultado: ${ultimoErro})`);
    }
  }
})().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
NODE
}

grupo="${GRUPO_E2E:-}"
case "$grupo" in
  erros)
    npm ci
    npx cypress install
    E2E_TEST=true NODE_ENV=production npm run build > cypress/ci-logs/erros-build.log 2>&1
    if [[ -d public ]]; then cp -r public .next/standalone/public; fi
    cp -r .next/static .next/standalone/.next/static
    NODE_ENV=production E2E_TEST=true PORT=5174 HOSTNAME=0.0.0.0 node .next/standalone/server.js > cypress/ci-logs/erros-server.log 2>&1 &
    erros_pid=$!
    aguardar_http 120 "http://127.0.0.1:5174/esqueci-senha"
    npx cypress run --browser electron --config baseUrl=http://127.0.0.1:5174 --spec cypress/e2e/paginas-erro.cy.ts
    exit 0
    ;;
  auth|publico|doacoes|perfil|admin)
    ;;
  *)
    echo "GRUPO_E2E inválido ou não informado: '${grupo}'" >&2
    exit 1
    ;;
esac

backend_project='f-brica-de-software-i-2026-1%2Fbanco-de-doa-es%2Fbackend-api-banco-de-doacoes'
backend_dir="${CI_PROJECT_DIR:-$(pwd)}/.ci-backend"
rm -rf "$backend_dir"
mkdir -p "$backend_dir"

node - "${CI_API_V4_URL}/projects/${backend_project}/repository/archive.tar.gz?sha=dev" "cypress/ci-logs/backend.tar.gz" <<'NODE'
const { createWriteStream } = require("node:fs");
const { Readable } = require("node:stream");
const { pipeline } = require("node:stream/promises");

(async () => {
  const response = await fetch(process.argv[2], {
    // GitLab pode rejeitar Sec-Fetch-Mode: cors enviado por padrão pelo Node.
    mode: "same-origin",
    headers: { "JOB-TOKEN": process.env.CI_JOB_TOKEN },
  });
  if (!response.ok || !response.body) {
    throw new Error(`Falha ao baixar o backend (HTTP ${response.status}).`);
  }
  await pipeline(Readable.fromWeb(response.body), createWriteStream(process.argv[3]));
})().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
NODE

tar -xzf cypress/ci-logs/backend.tar.gz --strip-components=1 -C "$backend_dir"
rm -f cypress/ci-logs/backend.tar.gz

npm ci
npx cypress install

(
  cd "$backend_dir"
  npm ci
  npm run prisma:generate
  node -e '
    const { Client } = require("pg");
    (async () => {
      for (let i = 0; i < 60; i += 1) {
        const client = new Client({ connectionString: process.env.DATABASE_URL });
        try {
          await client.connect();
          await client.end();
          return;
        } catch {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
      throw new Error("PostgreSQL de teste (postgres-test:5432) não ficou disponível.");
    })().catch((e) => { console.error(e.message); process.exit(1); });
  '
  npx prisma migrate deploy
  npm run seed:cypress
)

(
  cd "$backend_dir"
  exec node server.js
) > cypress/ci-logs/api.log 2>&1 &
api_pid=$!

API_INTERNAL_URL=http://localhost:7341 \
  NEXT_PUBLIC_API_URL=http://localhost:7341 \
  DEV_LOGIN_EMAIL= \
  DEV_LOGIN_SENHA= \
  NEXT_PUBLIC_IMAGES_URL="${NEXT_PUBLIC_IMAGES_URL:-http://localhost:7341}" \
  ./node_modules/.bin/next dev -p 5173 > cypress/ci-logs/frontend.log 2>&1 &
front_pid=$!

aguardar_http 120 "http://localhost:7341/categorias" "http://localhost:5173/login"

case "$grupo" in
  perfil)
    npx cypress run --browser electron --config baseUrl=http://localhost:5173 --spec \
      "cypress/e2e/perfil/desativar-conta.cy.ts,cypress/e2e/perfil/gestao-perfil.cy.ts,cypress/e2e/perfil/minhas-denuncias.cy.ts,cypress/e2e/perfil/pessoa-sintetica.cy.ts"

    if [[ -n "${front_pid:-}" ]] && kill -0 "$front_pid" 2>/dev/null; then
      kill "$front_pid" 2>/dev/null || true
      wait "$front_pid" 2>/dev/null || true
    fi
    front_pid=""
    node -e '
      const net = require("node:net");
      (async () => {
        for (let i = 0; i < 30; i += 1) {
          const ocupado = await new Promise((resolve) => {
            const s = net.connect(5173, "127.0.0.1");
            s.once("connect", () => { s.destroy(); resolve(true); });
            s.once("error", () => resolve(false));
          });
          if (!ocupado) return;
          await new Promise((r) => setTimeout(r, 500));
        }
        throw new Error("Porta 5173 permaneceu ocupada ao reiniciar o Next.js para minhas-avaliacoes.");
      })().catch((e) => { console.error(e.message); process.exit(1); });
    '
    rm -f .next/dev/lock

    node tests/fixtures/avaliacoes-api.mjs 19051 > cypress/ci-logs/avaliacoes-fixture.log 2>&1 &
    fixture_pid=$!
    API_INTERNAL_URL=http://127.0.0.1:19051 \
      NEXT_PUBLIC_API_URL=http://127.0.0.1:19051 \
      DEV_LOGIN_EMAIL= \
      DEV_LOGIN_SENHA= \
      ./node_modules/.bin/next dev -p 5173 > cypress/ci-logs/frontend-avaliacoes.log 2>&1 &
    front_pid=$!

    aguardar_http 120 "http://127.0.0.1:19051/__test/state" "http://localhost:5173/login"
    npx cypress run --browser electron --config baseUrl=http://localhost:5173 --spec "cypress/e2e/perfil/minhas-avaliacoes.cy.ts"
    ;;
  *)
    npx cypress run --browser electron --config baseUrl=http://localhost:5173 --spec "cypress/e2e/${grupo}/*.cy.ts"
    ;;
esac
