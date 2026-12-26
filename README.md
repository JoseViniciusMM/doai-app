# DoaI · Banco de Doações

Plataforma web para **doar e receber itens usados**. Quem tem algo parado anuncia o item com fotos. Quem precisa demonstra interesse. O doador escolhe para quem doar, e os dois confirmam a entrega. Depois da doação, um avalia o outro, o que forma a reputação de cada usuário. Há também denúncias e um painel de administração para moderar a plataforma.

Projeto acadêmico desenvolvido em equipe no FSLab, com **frontend em Next.js** e **API REST em Express**.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_7-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_18-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

> **Demonstração:** frontend em <https://doai-doa.app.fslab.dev/> e API em <https://doai.app.fslab.dev>. Esse ambiente usa dados reais: não rode seeds nem testes destrutivos nele.

---

## Sumário

- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Como executar](#como-executar)
- [Fluxo de uma doação](#fluxo-de-uma-doação)
- [API](#api)
- [Telas do frontend](#telas-do-frontend)
- [Autenticação e segurança](#autenticação-e-segurança)
- [Testes](#testes)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Documentação](#documentação)

---

## Funcionalidades

**Para quem doa**
- Anunciar itens com categoria, condição, localização e até 5 fotos
- Ver quem demonstrou interesse e aceitar ou recusar cada pedido
- Confirmar a entrega e acompanhar o histórico de anúncios

**Para quem recebe**
- Buscar doações com filtros de categoria, condição, cidade, UF e ordenação
- Demonstrar interesse em um item e acompanhar as solicitações
- Confirmar o recebimento

**Para todos**
- Cadastro com validação de CPF, login, recuperação de senha e login com Google (opcional)
- Perfil público com anúncios, histórico e avaliações recebidas
- Avaliar o outro participante depois de uma doação concluída
- Denunciar itens ou usuários, e reportar problemas técnicos
- Notificações dentro da plataforma

**Para administradores**
- Dashboard com métricas em tempo real (Server-Sent Events)
- Gestão de usuários: bloquear, desbloquear, inativar, suspender e reativar
- Moderação de itens, categorias, denúncias e reportes de problema
- Auditoria de todas as ações administrativas

## Arquitetura

```mermaid
flowchart LR
    U[Usuário no navegador] --> F["Frontend · Next.js<br/>:5173"]
    F -- "Server Actions<br/>Bearer / cookie HttpOnly" --> A["API · Express<br/>:7340"]
    A --> DB[(PostgreSQL)]
    A --> S["Fotos<br/>disco local ou S3"]
    A --> M[E-mail SMTP]
```

| Parte | Pasta | Porta local | Responsabilidade |
|---|---|---|---|
| **Frontend** | [`frontend-banco-de-doacoes`](frontend-banco-de-doacoes) | `5173` | Interface em Next.js com App Router, Server Actions e Storybook |
| **API** | [`backend-api-banco-de-doacoes`](backend-api-banco-de-doacoes) | `7340` | Regras de negócio, autenticação, uploads, notificações e documentação OpenAPI |

Na API, as camadas seguem `routes → controllers → services → repositories → Prisma Client → PostgreSQL`.

## Tecnologias

| Camada | Tecnologias |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Base UI, TanStack Query, nuqs, Lucide |
| **API** | Node.js 24, Express 5, Zod, Multer + Sharp (fotos), Nodemailer, Winston, Helmet, express-rate-limit |
| **Banco** | PostgreSQL 18 com Prisma ORM 7 e `@prisma/adapter-pg` |
| **Autenticação** | Better Auth (sessões persistidas, plugin Bearer), BcryptJS |
| **Documentação** | OpenAPI 3 com Scalar e coleção Postman |
| **Testes** | Jest + Supertest (API), `node:test` (frontend), Cypress (E2E), Storybook com addon de acessibilidade |
| **Infra** | Docker / Docker Compose e GitLab CI |

## Como executar

### Pré-requisitos

- [Docker](https://www.docker.com/) com Docker Compose
- [Node.js](https://nodejs.org/) 24 (ou 22.12+) e npm

### 1. API e banco

```bash
cd backend-api-banco-de-doacoes
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
docker compose up --build -d
docker compose exec api npm run db:seed   # opcional: massa de demonstração
```

No `.env`, defina pelo menos `BETTER_AUTH_SECRET` (um segredo aleatório com 32+ caracteres), `BETTER_AUTH_URL` (`http://localhost:7340`) e `BETTER_AUTH_TRUSTED_ORIGINS` (incluindo `http://localhost:5173`).

O container espera o PostgreSQL ficar saudável, aplica as migrations e sobe a API.

| Serviço | Endereço |
|---|---|
| API | <http://localhost:7340> |
| Documentação (Scalar) | <http://localhost:7340/docs> |
| OpenAPI JSON | <http://localhost:7340/docs.json> |
| PostgreSQL | `localhost:5432` |
| PostgreSQL de testes | `localhost:5433` |

> Prefere rodar a API fora do Docker? Suba só os bancos com `docker compose up -d postgres postgres-test` e siga a "Opção B" do [README da API](backend-api-banco-de-doacoes/README.md#opção-b---postgresql-no-docker-e-api-no-host).

### 2. Frontend

```bash
cd frontend-banco-de-doacoes
cp .env.example .env.local    # ajuste NEXT_PUBLIC_API_URL=http://localhost:7340
npm ci
npm run dev
```

A aplicação abre em <http://localhost:5173>. O Storybook roda com `npm run storybook`, em <http://localhost:6006>.

> O `NEXT_PUBLIC_API_URL` entra no bundle durante a build. Se o endereço da API mudar, é preciso gerar a build de novo.

### Usuários do seed

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@doai.com` | valor de `ADMIN_SENHA` (padrão `Admin@123`) |
| Usuário comum | `carlos@email.com` | `Senha@123` |
| Usuário suspenso | `roberto@email.com` | `Senha@123` |
| Usuário inativo | `inativo@doai.com` | `Senha@123` |

> O seed **apaga e recria** os dados do banco. Use só em ambiente local.

### Variáveis de ambiente principais

**API** (`backend-api-banco-de-doacoes/.env`)

| Variável | Para quê |
|---|---|
| `DATABASE_URL` / `TEST_DATABASE_URL` | Conexão com o PostgreSQL de desenvolvimento e de testes |
| `APP_PORT` / `API_HOST_PORT` | Porta interna da API e porta publicada no host |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS` | Configuração das sessões e origens confiáveis |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Login com Google (opcional) |
| `ADMIN_EMAIL`, `ADMIN_SENHA`, `ADMIN_NOME` | Administrador criado pelo seed |
| `EMAIL_*` / `DISABLED_EMAIL` | Envio de e-mails (recuperação de senha) |
| `FRONTEND_URL` / `BASE_URL` | Endereços usados em links e respostas |
| `RATE_LIMIT_ATIVO`, `TRUST_PROXY_HOPS`, `TRUST_PROXY_IPS` | Limitação de requisições e proxy reverso |
| `S3_BUCKET` / `S3_PUBLIC_URL` | Armazenamento de fotos em S3 (sem isso, as fotos ficam em disco) |
| `LOG_LEVEL`, `LOG_ENABLED` | Logs com Winston |

**Frontend** (`frontend-banco-de-doacoes/.env.local`)

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_API_URL` | Endereço público da API |
| `NEXT_PUBLIC_IMAGES_URL` | Endereço de onde as fotos são servidas |
| `ALLOWED_DEV_ORIGINS` | Origens extras liberadas no `next dev` |

## Fluxo de uma doação

```mermaid
stateDiagram-v2
    [*] --> DISPONIVEL: doador anuncia
    DISPONIVEL --> RESERVADO: doador aceita um interesse
    RESERVADO --> AGUARDANDO_CONFIRMACAO: doador confirma a entrega
    AGUARDANDO_CONFIRMACAO --> DOADO: interessado confirma o recebimento
    DOADO --> [*]: os dois podem se avaliar em até 30 dias
```

- Transações no banco impedem que duas ações ao mesmo tempo concluam a mesma etapa.
- Ao concluir, o contador de doações do doador sobe uma única vez, na mesma transação.
- Estado, doador, reserva e contadores não podem ser alterados pelo corpo das requisições.
- Cada participante avalia uma vez por item. A nota média (reputação) é atualizada junto com a avaliação.

## API

A referência interativa fica em `/docs` (Scalar) e o contrato OpenAPI em `/docs.json`. Há também uma coleção Postman em `/docs/postman`.

As respostas seguem o formato `{ data, message, errors }`. Os status mais comuns são `400` entrada inválida, `403` sem permissão, `404` não encontrado, `409` conflito, `429` limite de requisições e `498` sessão inválida ou ausente.

| Grupo | Rotas principais |
|---|---|
| **Autenticação** | `POST /usuario` · `POST /auth/login` · `POST /auth/logout` · `POST /auth/refresh-token` · `POST /auth/esqueci-senha` · `PUT /auth/redefinir-senha` · Better Auth em `/api/auth/*` |
| **Itens** | `GET /itemdoacao` (público, com filtros e paginação) · `GET/POST/PUT/DELETE /itemdoacao/:id` · `PUT /itemdoacao/:id/confirmar-entrega` · `PUT /itemdoacao/:id/confirmar-recebimento` · `PATCH /itens/:id/cancelar` |
| **Fotos** | `POST /itemdoacao/:id/fotos` · `PATCH /itemdoacao/:id/fotos/ordem` · `DELETE /itemdoacao/:id/fotos/:fotoId` |
| **Interesses** | `POST /interesses` · `GET /interesses/recebidos` · `PUT /interesses/:id/aceitar` · `PUT /interesses/:id/recusar` · `GET /itens/:id/interesses` |
| **Usuários e perfil** | `GET /usuario/:id` · `GET /usuario/:id/itens` · `GET /usuario/:id/avaliacoes` · `GET /perfil` · `PATCH /perfil/completar-cadastro` · `POST /perfil/foto` · desativação de conta em `/perfil/desativacao` |
| **Avaliações** | `GET /avaliacoes` · `GET /avaliacoes/:id` |
| **Denúncias e reportes** | `POST /denuncias` · `GET /denuncias/:id` · `POST /reportes` |
| **Notificações** | `GET /notificacoes` · `GET /notificacoes/contador` |
| **Categorias** | `GET /categorias` · `GET /categorias/:id` |
| **Administração** | `/admin/usuarios` · `/admin/itens` · `/admin/categorias` · `/admin/denuncias` · `/admin/reportes` · `/admin/metricas` (+ `/stream`) · `/admin/administracoes` (auditoria) |

Regras das fotos: até 5 por item, JPEG, PNG ou WebP, até 5 MB e 4096 px por lado. Cada imagem é decodificada e recodificada no servidor, e arquivos com tipo falso são rejeitados.

## Telas do frontend

| Rota | O que tem |
|---|---|
| `/` | Início, busca e as doações mais recentes |
| `/busca` | Resultados com filtros e paginação. `?anuncio=<id>` abre o anúncio num modal; `?doar=1` abre o formulário de anunciar |
| `/usuarios/[id]` | Perfil público do doador: anúncios, histórico e avaliações |
| `/login`, `/cadastro`, `/esqueci-senha`, `/redefinir-senha` | Autenticação e recuperação de senha |
| `/perfil` | Perfil, edição, meus anúncios, minhas solicitações, avaliações, denúncias e notificações |
| `/admin/*` | Dashboard, usuários, itens, categorias, denúncias, problemas e auditoria |
| `/ajuda`, `/termos`, `/privacidade` | Perguntas frequentes, termos de uso e política de privacidade |

Os componentes são reaproveitados no **Storybook**, com seletores de tema e viewport e addon de acessibilidade.

## Autenticação e segurança

- **Sessões opacas e revogáveis** do Better Auth, guardadas no PostgreSQL. Não é JWT: o logout revoga a sessão na hora, e o refresh troca o token e invalida o anterior.
- No frontend, o token fica num **cookie HttpOnly**, e as páginas protegidas conferem a sessão antes de buscar dados.
- Senhas guardadas só como **hash bcrypt**. A recuperação de senha dá uma resposta genérica, que não revela se a conta existe.
- O cadastro valida **CPF** (único), e-mail e UF. Perfil, situação da conta e contadores só podem ser alterados pelo servidor.
- **Rate limiting**, Helmet, CORS com origens confiáveis e validação de todas as entradas com Zod.
- Ser administrador não dá acesso irrestrito: as operações de dono continuam exigindo autoria, exceto o cancelamento de item.

## Testes

```bash
# API: testes unitários e HTTP (Jest + Supertest)
cd backend-api-banco-de-doacoes
npm test
npm run test:coverage

# Frontend: testes, lint e build
cd frontend-banco-de-doacoes
npm test
npm run lint
npm run build
```

- **API:** testes de rotas, services, repositories, middlewares e configuração, além de integração do Better Auth com um PostgreSQL real (`npm run test:integration`).
- **Frontend:** 20 especificações **Cypress** cobrindo autenticação, doações, perfil, administração e páginas públicas. Elas rodam contra uma API de testes isolada (porta `7341`, banco `doai_test`). O passo a passo está em [ambiente-cypress.md](frontend-banco-de-doacoes/documentacao/testes/ambiente-cypress.md).
- **CI:** o GitLab CI roda os testes da API e os testes, o lint e a build do frontend em cada merge request.

## Estrutura do repositório

```
.
├── backend-api-banco-de-doacoes/
│   ├── prisma/                schema e migrations
│   ├── src/
│   │   ├── routes/ controllers/ services/ repositories/
│   │   ├── middlewares/       autenticação, validação, rate limit
│   │   ├── docs/              definição OpenAPI
│   │   ├── seeds/             seed de demonstração e seed do Cypress
│   │   └── tests/
│   ├── documentacao/          contratos, rotas, planos de teste e Postman
│   ├── docker-compose.yml
│   └── docker-compose.production.yml
└── frontend-banco-de-doacoes/
    ├── app/                   rotas do Next.js: (auth), (protected), admin, busca...
    ├── components/            componentes por domínio e componentes de UI
    ├── cypress/e2e/           testes end-to-end
    ├── tests/                 testes com node:test
    ├── .storybook/
    └── documentacao/          implantação, Storybook e testes
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [README da API](backend-api-banco-de-doacoes/README.md) | Execução detalhada, Prisma, seed, CI/CD e ambiente Cypress |
| [README do frontend](frontend-banco-de-doacoes/README.md) | Execução, rotas, Storybook e publicação |
| [Contratos e requisitos atuais](backend-api-banco-de-doacoes/documentacao/contratos-requisitos-atuais.md) | Regras de negócio, autorização e respostas HTTP |
| [Rotas da API](backend-api-banco-de-doacoes/documentacao/rotas) | Detalhe por grupo: autenticação, usuário, interesse, avaliação, denúncia, administração |
| [Migração para Better Auth](backend-api-banco-de-doacoes/documentacao/migracao-better-auth.md) | Como a autenticação foi migrada |
| [Implantação na VM](frontend-banco-de-doacoes/documentacao/implantacao/deploy-vm.md) | Publicação do frontend |

---

Projeto acadêmico do **Banco de Doações DoaI**. Repositório mantido por [José Vinícius](https://github.com/JoseViniciusMM).
