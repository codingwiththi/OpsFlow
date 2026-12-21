# OpsFlow

O **OpsFlow** é uma plataforma full stack para modelagem, simulação, execução, monitoramento e automação de processos operacionais. O produto combina um motor de workflows multi-tenant com um **Digital Twin arquitetônico** em tempo real: cada fase vira uma plataforma isométrica, cada caso desliza sobre trilhas luminosas e o gestor enxerga em poucos segundos onde o gargalo está nascendo.

Este repositório está na **Fase 0 — Fundação**. A API NestJS, o schema Prisma multi-tenant, o `GET /health`, o shell do palco SVG e o CI já estão no lugar. Autenticação, CRUD de processos/casos, simulação What-If, Three.js e o copiloto de IA ficam para as releases seguintes.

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
│   │   ├── prisma/          # schema multi-tenant e migration inicial
│   │   └── src/
│   │       ├── health/      # GET /health
│   │       └── prisma/      # PrismaModule / PrismaService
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

5. Gere o client Prisma e aplique a migration inicial:

```bash
pnpm prisma:generate
pnpm prisma:migrate
```

Na primeira execução do `migrate`, aceite o nome já existente (`init`) ou rode `pnpm --filter @opsflow/api exec prisma migrate deploy` para aplicar a migration versionada sem criar outra.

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

Se o PostgreSQL não responder, a API continua no ar com `status: "degraded"` e `db.status: "down"`. Os testes unitário e HTTP mockam o `PrismaService`, então o CI não depende de serviços externos.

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

Redis já sobe no Compose porque a Release 2 usa BullMQ; a Fase 0 ainda não publica filas.

## Fora do escopo da Fase 0

- `AuthModule`, `ProcessesModule`, `CasesModule`
- Máquina de estados e regras de transição
- Three.js / React Three Fiber
- Copiloto de IA e motor What-If

## Licença

MIT © 2026 Thiago Moreira
