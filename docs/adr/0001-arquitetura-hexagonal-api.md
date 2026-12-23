# ADR 0001 — Arquitetura hexagonal e DDD pragmático na API

## Status

Aceito

## Contexto

A Release 1 concentrou autenticação, processos e casos em services NestJS que falavam Prisma e lançavam exceções HTTP. Isso misturava regra de negócio, persistência e borda.

## Decisão

`apps/api` passa a separar:

- **Domínio puro** em `src/domain`: agregados `Process` e `Case`, validação de grafo e erros de domínio, sem `@nestjs/*` e sem tipos gerados do Prisma.
- **Application** em `src/application`: casos de uso e ports (`UnitOfWork`, repositórios, `PasswordHasher`, `TokenService`, `DomainEventPublisher`).
- **Infraestrutura** em `src/infrastructure`: adapters Prisma, bcrypt e JWT.
- **Borda HTTP** em controllers NestJS e `DomainExceptionFilter`, que traduz erro de domínio para `400`, `401`, `404` ou `409`.

A porta de domain events grava `CaseEvent` no PostgreSQL. SSE e BullMQ ficam para a Release 2A.

## Consequências

Os contratos HTTP da Release 1 permanecem. A regra de negócio pode ser testada sem NestJS nem Prisma. A Release 2A pode plugar outro publisher de eventos sem reabrir o agregado `Case`.
