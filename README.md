# OpsFlow

O **OpsFlow** é uma plataforma full stack para modelagem, simulação, execução, monitoramento e automação de processos operacionais. O produto combina um motor de workflows multi-tenant com um **Digital Twin arquitetônico** em tempo real: cada fase vira uma plataforma isométrica, cada caso desliza sobre trilhas luminosas e o gestor enxerga em poucos segundos onde o gargalo está nascendo.

Este repositório está na **Release 1 — Core de negócio**. A API autentica por JWT, isola cada organização pelo `organizationId` e expõe o CRUD de processos, fases, transições e casos. A máquina de estados valida cada movimento contra `PhaseTransition` e grava `CaseEvent`. Simulação What-If, Three.js e o copiloto de IA ficam para as releases seguintes.

## Visão do produto

- **Modo Ao Vivo:** operação real no ritmo 1:1, com casos parados em cada etapa.
- **Modo What-If:** sandbox de simulação acelerada, sem contaminar o PostgreSQL.
- **Palco trocável:** o contrato `StageRenderer` isola a visualização. A primeira entrega usa **SVG isométrico**; Three.js / React Three Fiber entram depois, atrás da mesma interface.
- **Backend como fonte da verdade:** transições reais passam pela máquina de estados no NestJS (Release 1).

## Estrutura do monorepo

```text
OpsFlow/
├── apps/
│   ├── api/                 # NestJS + Prisma + PostgreSQL
│   │   ├── prisma/          # schema multi-tenant e migrations
│   │   └── src/
│   │       ├── domain/         # agregados, grafo e erros de domínio
│   │       ├── application/    # casos de uso e ports
│   │       ├── infrastructure/ # adapters Prisma, bcrypt e JWT
│   │       ├── presentation/   # filtro HTTP de erros de domínio
│   │       ├── auth/           # JWT, Guards e @CurrentUser
│   │       ├── processes/      # borda HTTP de processos
│   │       ├── cases/          # borda HTTP de casos
│   │       └── health/         # GET /health
│   └── web/                 # Next.js App Router + Tailwind
│       ├── app/             # página inicial
│       ├── components/stage # StageRenderer (SVG isométrico)
│       └── lib/stage        # contrato do palco
├── docker-compose.yml       # PostgreSQL 16 + Redis 7
├── .env.example
└── .github/workflows/ci.yml
```

O schema inicial cobre `Organization`, `User`, `Process`, `Phase`, `PhaseTransition`, `Case` e `CaseEvent`, com FKs e índices por tenant.

## Pré-requisitos

- Node.js **24.9+** (o Jest precisa dessa linha para carregar o NestJS 12, que é ESM-only)
- [pnpm](https://pnpm.io/) **10+**
- Docker e Docker Compose (PostgreSQL 16 e Redis 7)

O gerenciador escolhido é o **pnpm**, por workspaces nativos e lockfile único. Os comandos abaixo usam pnpm; o equivalente com npm exigiria workspaces no `package.json` da raiz e não é o fluxo suportado neste repositório.

## Passo a passo local

1. Clone o repositório e entre na pasta:

```bash
git clone https://github.com/codingwiththi/OpsFlow.git
cd OpsFlow
```

2. Use Node 24 e instale as dependências:

```bash
nvm use
corepack enable
pnpm install
```

3. Copie as variáveis de ambiente:

```bash
cp .env.example .env
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local
```

4. Suba PostgreSQL e Redis:

```bash
docker compose up -d
```

5. Gere o client Prisma e aplique as migrations:

```bash
pnpm prisma:generate
pnpm prisma:migrate
```

Para aplicar só as migrations versionadas, rode `pnpm --filter @opsflow/api exec prisma migrate deploy`. Defina `JWT_SECRET` no `.env` da API antes de subir o NestJS.

6. Suba API e web:

```bash
pnpm dev
```

- Web: [http://localhost:3000](http://localhost:3000)
- Health: [http://localhost:3001/health](http://localhost:3001/health)

A página inicial consulta `/health` e mostra o shell do palco isométrico com um grafo de demonstração.

## Comandos úteis

| Comando | O que faz |
| :--- | :--- |
| `pnpm install` | Instala o monorepo e gera o Prisma Client |
| `pnpm dev` | Sobe `apps/api` e `apps/web` em paralelo |
| `pnpm dev:api` | Sobe só a API na porta 3001 |
| `pnpm dev:web` | Sobe só o Next.js na porta 3000 |
| `pnpm prisma:generate` | Gera o Prisma Client |
| `pnpm prisma:validate` | Valida o schema Prisma |
| `pnpm prisma:migrate` | Aplica migrations no PostgreSQL local |
| `pnpm lint` | ESLint na API e no web |
| `pnpm typecheck` | TypeScript strict nos dois apps |
| `pnpm build` | Build de produção da API e do web |
| `pnpm test` | Jest/Supertest na API (`NODE_OPTIONS=--experimental-vm-modules`) e Vitest no web |
| `docker compose up -d` | Sobe PostgreSQL 16 e Redis 7 |
| `docker compose down` | Derruba os serviços locais |

## Health check

`GET /health` devolve o status da aplicação e do banco:

```json
{
  "status": "ok",
  "app": { "status": "ok" },
  "db": { "status": "up" },
  "timestamp": "2026-12-21T18:00:00.000Z"
}
```

Se o PostgreSQL não responder, a API continua no ar com `status: "degraded"` e `db.status: "down"`. O teste HTTP de `/health` ainda mocka o `PrismaService`. Os testes da Release 1 sobem a API contra o PostgreSQL e cobrem isolamento de leitura e escrita entre organizações, transições inválidas e JWT inválido ou expirado.

## Autenticação e domínio

`POST /auth/register` cria a organização e o primeiro usuário. Slug duplicado responde `409`. `POST /auth/login` recebe `organizationSlug`, `email` e `password`, porque o e-mail é único dentro da organização. As demais rotas exigem `Authorization: Bearer <token>` assinado em HS256. `JWT_SECRET` precisa ter ao menos 32 caracteres. O placeholder de `.env.example` serve só no desenvolvimento local; com `NODE_ENV=production` a API recusa esse valor.

A API segue arquitetura hexagonal: domínio puro, casos de uso, ports e adapters Prisma. As decisões estão em `docs/adr/`.

- Processos nascem em `DRAFT`. Fases e transições só mudam nesse estado, com trava na linha do processo. `POST /processes/:id/publish` valida o grafo — inclusive um caminho da fase inicial até uma terminal — e publica em `ACTIVE`.
- O campo `condition` da transição é recusado até existir um avaliador. Não fica gravado como regra decorativa.
- Casos só abrem em processo `ACTIVE`, entram na fase de menor `order` e só avançam quando existe `PhaseTransition` da fase atual para o destino. O movimento só grava se `currentPhaseId` e `status` ainda forem os lidos. Fase terminal conclui o caso. Cada criação e movimento grava `CaseEvent`.
- Recurso de outra organização responde `404`, sem vazar existência.

## Stack desta fase

| Camada | Escolha |
| :--- | :--- |
| Monorepo | pnpm workspaces |
| API | NestJS 12, TypeScript 6 strict, ESLint, Prettier, Jest, Supertest |
| Validação | class-validator / class-transformer + ValidationPipe global |
| Dados | Prisma 7 + PostgreSQL 16 |
| Web | Next.js 16 App Router, React 19, Tailwind CSS 4 |
| Palco | SVG isométrico (`StageRenderer`) |
| Infra local | Docker Compose (PostgreSQL 16 + Redis 7) |
| CI | GitHub Actions |

Redis já sobe no Compose porque a Release 2 usa BullMQ; a Release 1 ainda não publica filas. O CI sobe PostgreSQL 16, aplica as migrations e roda os testes HTTP.

## Fora do escopo da Release 1

- Stream de eventos, palco ligado ao estado real e builder visual
- Three.js / React Three Fiber
- Copiloto de IA e motor What-If

## Licença

MIT © 2026 Thiago Moreira
