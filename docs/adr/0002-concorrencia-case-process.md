# ADR 0002 — Concorrência otimista em Case e pessimista em Process

## Status

Aceito

## Contexto

Dois movimentos simultâneos do mesmo caso podiam ambos passar na validação e gravar eventos. Publicar um processo enquanto o grafo mudava podia ativar um desenho diferente do validado.

## Decisão

- **Case:** trava otimista. O movimento só grava se `currentPhaseId` e `status` ainda forem os lidos. Conflito vira `ConcurrencyConflictError` e HTTP `409`.
- **Process:** trava pessimista. Publicação, arquivamento e edição do grafo fazem `SELECT … FOR UPDATE` na linha do processo dentro da unidade de trabalho.

Casos mudam com frequência e cada um é uma linha isolada. O grafo do processo é editado por poucas operações e precisa ver um snapshot estável na publicação.

## Consequências

A API continua respondendo `409` no segundo movimento concorrente. A Release 2A pode animar o palco a partir do estado confirmado, sem dois `case.moved` para o mesmo avanço.
