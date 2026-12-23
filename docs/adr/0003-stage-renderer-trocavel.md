# ADR 0003 — Contrato trocável StageRenderer

## Status

Aceito

## Contexto

A visão pede SVG isométrico primeiro e Three.js/R3F só depois que o grafo e a simulação estiverem sólidos. Acoplar a página ao renderer impediria essa troca.

## Decisão

O host do palco depende apenas do contrato `StageRenderer`: `graph`, `cases`, `mode`, `theme`, `selectedCaseId`, `onSelectPhase` e `onSelectCase`. A implementação atual é `IsometricStageRenderer`. Three.js/R3F, quando entrar na Release 2B, substitui o renderer atrás da mesma interface, sem mudar regra de processo nem o estado da página.

## Consequências

A Release 2A pode ligar o palco SVG ao estado real da API. A Release 2B troca só a camada visual.
