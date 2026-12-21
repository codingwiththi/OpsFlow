# OpsFlow — Documento de Visão e Arquitetura do Produto

> **Status:** Versão 1.2 — Escopo e Caso de Uso End-to-End detalhados para implementação (Grok Build + Cursor)  
> **Repositório:** `https://github.com/codingwiththi/OpsFlow`  
> **Autor:** Thiago Moreira (`@codingwiththi`)

---

## 1. Visão e Propósito do Produto

O **OpsFlow** é uma plataforma full stack para **modelagem, simulação, execução, monitoramento e automação de processos operacionais**, combinando um motor de workflows multi-tenant com uma **visualização 3D interativa em tempo real** inspirada em uma linha de produção industrial.

O propósito do produto é transformar processos de negócio — normalmente escondidos em planilhas, e-mails, mensagens soltas ou fluxogramas estáticos — em **operações vivas, simuláveis, rastreáveis e mensuráveis**, onde qualquer pessoa consegue testar um desenho antes de colocá-lo no ar e enxergar instantaneamente onde cada demanda está, onde o fluxo trava e qual etapa está estourando o SLA.

---

## 2. O Problema que o OpsFlow Resolve

### A dor real nas empresas
Desenhar, redesenhar e manter processos atualizados é um dos maiores gargalos operacionais nas organizações:
- Processos são mapeados uma única vez em um diagrama estático e ficam desatualizados semanas depois.
- Times mudam etapas ou adicionam camadas de aprovação **no escuro**, sem saber quantos dias isso vai adicionar ao prazo final ou onde a fila vai acumular.
- Quando uma empresa tenta automatizar uma operação sem primeiro estruturar e validar suas etapas, transições e responsabilidades, o resultado é apenas acelerar o erro.
- Gestores e equipes operacionais perdem visibilidade: não sabem quantos casos estão parados em cada fase, qual é o tempo médio de ciclo (**Cycle Time**) ou onde estão os gargalos reais.

### Contexto de mercado (Future of Jobs Report 2027)
O **Future of Jobs Report 2027** do Fórum Econômico Mundial (publicado em dezembro de 2026, com horizonte 2027–2032) reforça a relevância estrutural desse problema:
- **Process Automation Specialists** aparece como a **2ª profissão de tecnologia que mais cresce no mundo (+43%)**, saltando 18 posições em relação ao relatório de 2025.
- A conclusão do relatório destaca que transformar tecnologia e IA em ganhos duradouros depende diretamente de **repensar o desenho do trabalho e dos processos** (*rethinking the design of work*).

O OpsFlow nasce exatamente nessa interseção: **engenharia de software aplicada à estruturação, simulação, visualização e automação de processos**.

---

## 3. Diferenciação em Relação a BPM Tradicionais

Ferramentas tradicionais de BPM e diagramação — como **Bizagi**, **Draw.io** ou **Lucidchart** — tratam o processo como um **desenho estático de caixinhas e setas**:
- O diagrama serve para documentação, mas fica desconectado da execução real do dia a dia.
- Olhar um fluxograma cheio de blocos e conectores não transmite senso imediato de **fluxo, fila, acúmulo ou gargalo** — e não permite testar o impacto de uma mudança antes de aplicá-la.

### A abordagem do OpsFlow
O OpsFlow propõe modelar, simular e acompanhar processos como uma **simulação viva de linha de produção (planta industrial)**:
- Em vez de caixinhas e setas paradas, cada **fase** do processo é representada como uma **estação de trabalho** na planta.
- Cada **caso** (demanda, pedido, ticket, solicitação) é um **item físico/produto** se deslocando pela esteira entre estações em tempo real.
- Mesmo **antes de existir qualquer dado real em produção**, o usuário pode rodar o processo em **Modo Simulação**, testar cenários (*What-If*) e ver o gargalo se formando na planta 3D antes de tomar a decisão de desenho ou remodelagem.

---

## 4. Caso de Uso Principal (Jornada End-to-End)

Esta é a jornada central do produto, documentada passo a passo para alinhar design, backend, simulação e frontend:

1. **Criação por texto livre assistida por IA (`DRAFT`):**
   - O usuário descreve o processo desejado em linguagem natural (ex.: *"Onboarding de novo cliente B2B com triagem comercial, validação jurídica, configuração técnica e go-live"*).
   - A IA gera uma estrutura validada (via **Zod Structured Outputs**) contendo as **estações (fases)**, **SLAs sugeridos**, **capacidade estimada** e **transições válidas** (incluindo ramificações de aprovação/rejeição), salvando o processo em estado **`DRAFT`**.
2. **Ativação do Modo Simulação sem dados reais:**
   - Antes de publicar o processo ou cadastrar qualquer demanda real, o usuário liga o **Modo Simulação**.
   - A planta industrial 3D entra em movimento com **casos sintéticos** percorrendo a esteira entre as estações em tempo real.
3. **Injeção interativa de gargalo ("What-If"):**
   - Com a simulação rodando, o usuário interage diretamente com o fluxo — por exemplo, **adicionando uma etapa de pré-aprovação** antes de uma estação crítica, reduzindo capacidade de atendimento ou aumentando a taxa de rejeição/retrabalho.
   - O **motor matemático determinístico** recalcula em tempo real o **Lead Time total**, o **Cycle Time por estação**, o **tamanho da fila** e os **alertas de SLA**, refletindo imediatamente o acúmulo visual na esteira 3D.
4. **Diagnóstico e proposta de remodelagem pela IA:**
   - A IA lê as métricas reais geradas pelo motor determinístico, **diagnostica onde e por que o fluxo travou** e propõe ajustes concretos de remodelagem (ex.: paralelizar validações, mover a pré-aprovação apenas para casos acima de um valor ou ajustar SLA/capacidade), comparando o cenário *antes vs. depois*.
5. **Publicação para operação real (`ACTIVE`):**
   - Satisfeito com o desenho validado na simulação, o usuário publica o processo do estado **`DRAFT`** para **`ACTIVE`**.
   - A partir desse momento, a mesma planta 3D passa a refletir **casos reais** persistidos no PostgreSQL e auditados via `CaseEvent`.

---

## 5. Funcionalidades-Chave

### 5.1 Modelagem Estruturada do Processo (Grafo com Ramificações)
- **Processos:** fluxos operacionais isolados por organização (**multi-tenant**), com ciclo de vida explícito (`DRAFT` → `ACTIVE` → `ARCHIVED`).
- **Fases (Estações):** etapas do processo com `order`, **SLA (em horas)**, capacidade de simulação, tempo médio estimado e indicação de fase terminal.
- **Transições (`PhaseTransition`):** arestas explícitas do grafo (`fromPhaseId`, `toPhaseId`, `condition`/`label`), permitindo **ramificações, aprovações e fluxos de rejeição/retrabalho** (não apenas listas lineares).
- **Passos (Steps):** ações, checklists ou gatilhos executados dentro de uma fase.
- **Casos (Cases):** instâncias vivas que percorrem o processo, carregando título, prioridade, status, metadados em JSON e histórico auditável de eventos (`CaseEvent`).

### 5.2 Visualização 3D Interativa em Tempo Real
- **Planta industrial simulada no navegador:** estações geométricas limpas representando fases, esteiras conectando transições e indicadores visuais de carga e SLA (verde/âmbar/vermelho).
- **Produto na esteira em tempo real:** quando um caso muda de fase (real ou simulado), o item correspondente se move fisicamente pela esteira até a próxima estação na cena 3D.
- **Inspeção interativa:** clique em uma estação ou em um caso na cena 3D para inspecionar detalhes, histórico de eventos, tempo parado na etapa e ações disponíveis.

### 5.3 Modo Simulação Interativa ("What-If") — Separação Determinístico vs. IA
Para garantir rigor de engenharia e previsibilidade, a simulação separa estritamente **cálculo** de **assistência cognitiva**:
- **Motor Matemático Determinístico (TypeScript):** responsável exclusivo por calcular Lead Time, Cycle Time, tamanho de fila, utilização da estação e violações de SLA a partir de parâmetros explícitos (taxa de chegada, tempo de processamento por estação, capacidade/atendentes e taxa de rejeição/retrabalho). **O LLM nunca inventa ou "chuta" números de Lead Time.**
- **Copiloto de IA (Structured Outputs + Diagnóstico):** responsável por:
  1. Converter a descrição em texto livre do usuário em um grafo inicial de estações, transições e SLAs sugeridos.
  2. Sugerir parâmetros realistas de simulação para o domínio descrito.
  3. Ler o resultado do motor determinístico, explicar o gargalo em linguagem objetiva e propor remodelagens comparáveis (*antes vs. depois*).

### 5.4 Métricas, Automações e Camada de IA Operacional
- **Métricas operacionais reais:** Lead Time, Cycle Time por fase, vazão (throughput) e alertas de violação de SLA.
- **Motor de automações assíncronas:** filas com retry, backoff exponencial, idempotência, Dead Letter Queue (DLQ) e webhooks assinados com HMAC.
- **Camada de IA em produção:** nós de classificação/roteamento de casos com saída estruturada validada (**Zod Structured Outputs**), pausa para aprovação humana (**Human-in-the-loop**), auditoria de custo/latência e suíte de avaliações (**Evals**) no CI.

---

## 6. Stack Técnica Decidida

| Camada | Tecnologia | Papel no Projeto |
| :--- | :--- | :--- |
| **Arquitetura do Repo** | Monorepo (`apps/api` + `apps/web`) | Separação clara entre backend e frontend com scripts e CI unificados |
| **Backend** | **NestJS** + TypeScript (strict) | Arquitetura modular, injeção de dependência, DTOs/ValidationPipe, Guards, máquina de estados e motor determinístico de simulação |
| **Frontend** | **Next.js** (App Router) + TypeScript + Tailwind CSS | Interface web moderna, painel operacional, builder de processos, controles de simulação e host da cena 3D |
| **Renderização 3D** | **Three.js** (integrado ao ecossistema React/Next.js) | Planta industrial 3D interativa rodando nativamente no browser com geometria limpa e minimalista |
| **Banco de Dados** | **PostgreSQL 16** + **Prisma ORM** | Persistência relacional multi-tenant (`Organization`, `User`, `Process`, `Phase`, `PhaseTransition`, `Case`, `CaseEvent`) |
| **Filas e Cache** | **Redis 7** (+ BullMQ na Release 2) | Processamento assíncrono de automações, retentativas e suporte a eventos em tempo real |
| **Infra Local e CI** | **Docker Compose** + **GitHub Actions** | Ambiente reproduzível em 1 comando + pipeline de lint, typecheck, build e testes (Jest/Supertest) |

---

## 7. Decisão Arquitetural: Por que Three.js em vez de Unity

A decisão de adotar **Three.js** em vez de **Unity** para a visualização 3D foi tomada por critérios práticos de engenharia, entrega e foco de aprendizado:

1. **Execução nativa no navegador sem atrito:** Three.js roda direto no browser via WebGL/WebGPU, sem plugin e com carregamento rápido — essencial para uma demonstração pública acessível em um clique.
2. **Integração direta com a stack já escolhida:** conversa nativamente com **TypeScript, React e Next.js**, compartilhando tipos e estado sem precisar manter duas stacks e dois pipelines de build distintos.
3. **Evita overkill no estágio atual:** Unity (WebGL) traz builds pesados, pipeline de exportação complexo e uma curva de aprendizado em C#/engine que desviaria meses do foco principal do projeto: **arquitetura backend em NestJS, modelagem multi-tenant e engenharia de workflows**.
4. **Qualidade visual suficiente para uma demo de alto impacto:** geometria limpa, materiais, iluminação, câmera orbital e animação fluida de objetos seguindo o grafo do processo já entregam uma experiência marcante no browser sem virar projeto de modelagem 3D.
5. **Desacoplamento preserva a opção futura:** como o motor do processo vive 100% no backend e expõe um contrato de grafo + stream de eventos, o renderer 3D é uma camada substituível. Se o projeto evoluir no futuro e justificar outra engine, o renderer pode ser trocado sem reescrever o backend.

---

## 8. Desafio Técnico Principal: Sincronização Grafo ↔ Cena 3D em Tempo Real

O coração técnico do OpsFlow está em manter o **modelo lógico do processo (grafo + máquina de estados)** perfeitamente sincronizado com a **cena 3D em tempo real**, suportando tanto a **operação real** quanto o **Modo Simulação ("What-If")** sem acoplar regra de negócio à camada visual.

### Princípios arquiteturais para resolver esse desafio
- **Backend como única fonte de verdade (Single Source of Truth):** a cena 3D nunca decide se um caso pode avançar de fase. Toda transição real passa pela máquina de estados no NestJS, é validada contra `PhaseTransition`, persistida no PostgreSQL e registrada em `CaseEvent`.
- **Modelo declarativo de grafo:** o backend entrega a topologia do processo (nós = fases, arestas = transições válidas com condições, posições/ordem) e o snapshot atual dos casos. A cena 3D traduz esse grafo em estações e esteiras de forma determinística.
- **Isolamento estrito entre Operação Real e Modo Simulação:** a simulação reutiliza o **mesmo contrato de grafo e o mesmo formato de eventos** da operação real, mas roda em sandbox/memória com casos sintéticos e alterações hipotéticas (como injeção de uma fase de pré-aprovação ou redução de capacidade), sem jamais contaminar os dados reais no PostgreSQL.
- **Propagação em tempo real por eventos (SSE / WebSocket):** cada transição confirmada (real ou simulada) emite um evento tipado (`case.created`, `case.moved`, `case.sla_breached`, `case.completed`). O frontend consome o stream e dispara a animação correspondente na esteira.
- **Reconciliação e resiliência:** em caso de reconexão de rede ou eventos fora de ordem, o cliente reconcilia a cena a partir do estado canônico da API (usando timestamps/versões de evento), evitando "itens fantasmas" ou dessincronização visual.
- **Separação entre estado de domínio e estado de animação:** o estado de domínio reflete onde o caso *está*; o estado de animação interpola suavemente o deslocamento físico do objeto entre a estação de origem e a estação de destino.

---

## 9. Roadmap Sugerido (Ordem Estrita de Execução)

> **Regra de foco:** não avançar para Three.js ou IA antes de fechar 100% a Release 1 em NestJS com testes HTTP passando.

### Fase 0 — Fundação de Infraestrutura *(em andamento no Grok Build)*
- Monorepo (`apps/api` NestJS + `apps/web` Next.js App Router).
- `docker-compose.yml` com PostgreSQL 16 e Redis 7.
- Prisma configurado com schema multi-tenant inicial (`Organization`, `User`, `Process`, `Phase`, `Case`, `CaseEvent`) e migration inicial.
- Endpoint `GET /health` com testes unitário e HTTP (Supertest) + GitHub Actions CI.

### Release 1 — Core de Negócio *(construção hands-on no Cursor para domínio de NestJS)*
- **`AuthModule`:** autenticação JWT, Guards, decorator `@CurrentUser` e isolamento estrito por `organizationId`.
- **`ProcessesModule`:** CRUD de processos (`DRAFT` / `ACTIVE`), fases (com ordem e SLA) e tabela `PhaseTransition` para suportar ramificações e rejeições.
- **`CasesModule`:** criação e movimentação de casos com máquina de estados validada e gravação automática de `CaseEvent`.
- Cobertura de testes HTTP (Supertest) nos fluxos críticos de isolamento multi-tenant e transições inválidas.

### Release 2 — Visualização 3D, Motor Determinístico de Simulação, Tempo Real e Automações
- Stream de eventos em tempo real (**SSE ou WebSocket**) conectando transições da API ao frontend.
- **Cena 3D em Three.js:** planta industrial minimalista com estações por fase, esteiras e animação de casos percorrendo o fluxo em tempo real.
- **Modo Simulação Interativa ("What-If"):** motor determinístico em TypeScript com casos sintéticos, inserção interativa de gargalos (ex.: etapa de pré-aprovação) e recálculo instantâneo de Lead Time, fila e SLA.
- Builder visual para criação e ajuste de fases/transições.
- Painel de métricas reais (**Lead Time**, **Cycle Time** por fase e alertas de **SLA**).
- Motor assíncrono de automações com **BullMQ + Redis** (idempotência, retry/backoff, DLQ e webhooks assinados com HMAC).

### Release 3 — Camada de IA em Produção e Copiloto de Remodelagem
- **Geração de Processo por Texto Livre:** usuário descreve o processo em linguagem natural e a IA gera estações, transições e SLAs em `DRAFT` via **Zod Structured Outputs**.
- **Copiloto de Simulação e Remodelagem:** IA lê os resultados do motor determinístico, diagnostica gargalos e propõe alternativas de desenho (*antes vs. depois*) antes da publicação em `ACTIVE`.
- Nó de IA para classificação e roteamento automático de casos com pausa para revisão humana (**Human-in-the-loop**).
- Logs de auditoria, latência e custo por execução + suíte de **Evals** integrada ao CI.

---

## 10. Contexto de Portfólio

- **Projeto 100% pessoal e público:** o OpsFlow é um projeto autoral para o portfólio público de Thiago Moreira (`github.com/codingwiththi/OpsFlow`), **sem vínculo corporativo** e sem dados ou código proprietário de nenhuma empresa.
- **Objetivo profissional:** consolidar engenharia de software em **nível Pleno** (arquitetura backend em NestJS, modelagem multi-tenant, testes automatizados, mensageria e observabilidade) e construir um caso técnico concreto na trilha de **Engenharia de Automação de Processos e Workflows com IA**.
- **Critério de qualidade:** cada release prioriza código limpo, histórico de PRs organizado, decisões arquiteturais documentadas e ambiente local reproduzível — funcionando tanto como produto demonstrável quanto como prova técnica de engenharia.
