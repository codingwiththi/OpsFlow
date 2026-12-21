# OpsFlow — Documento de Visão e Arquitetura do Produto

> **Status:** Versão 1.4 — Visão, Caso de Uso End-to-End, Modos Operacionais (`Ao Vivo` + `What-If`), Direção Visual e Arquitetura de Renderização Trocável (**SVG Isométrico primeiro → Three.js/R3F depois**)  
> **Repositório:** `https://github.com/codingwiththi/OpsFlow`  
> **Autor:** Thiago Moreira (`@codingwiththi`)

---

## 1. Visão e Propósito do Produto

O **OpsFlow** é uma plataforma full stack para **modelagem, simulação, execução, monitoramento e automação de processos operacionais**, combinando um motor de workflows multi-tenant com um **Digital Twin arquitetônico e interativo em tempo real**.

O propósito do produto é transformar processos de negócio — normalmente escondidos em planilhas, e-mails, mensagens soltas ou fluxogramas estáticos — em **operações vivas, simuláveis, rastreáveis e mensuráveis**, onde um gestor consegue enxergar em três segundos onde o gargalo está nascendo agora, acompanhar cada cliente/caso em tempo real e testar mudanças de desenho antes de colocá-las no ar.

---

## 2. O Problema que o OpsFlow Resolve

### A dor real nas empresas
Desenhar, redesenhar e manter processos atualizados é um dos maiores gargalos operacionais nas organizações:
- Processos são mapeados uma única vez em um diagrama estático e ficam desatualizados semanas depois.
- Times mudam etapas ou adicionam camadas de aprovação **no escuro**, sem saber quantos dias isso vai adicionar ao prazo final ou onde a fila vai acumular.
- Quando uma empresa tenta automatizar uma operação sem primeiro estruturar e validar suas etapas, transições e responsabilidades, o resultado é apenas acelerar o erro.
- Gestores e equipes operacionais perdem visibilidade: não sabem quantos casos estão parados em cada fase, há quanto tempo cada cliente aguarda, qual é o tempo médio de ciclo (**Cycle Time**) ou onde os gargalos reais estão se formando.

### Contexto de mercado (Future of Jobs Report 2027)
O **Future of Jobs Report 2027** do Fórum Econômico Mundial (publicado em dezembro de 2026, com horizonte 2027–2032) reforça a relevância estrutural desse problema:
- **Process Automation Specialists** aparece como a **2ª profissão de tecnologia que mais cresce no mundo (+43%)**, saltando 18 posições em relação ao relatório de 2025.
- A conclusão do relatório destaca que transformar tecnologia e IA em ganhos duradouros depende diretamente de **repensar o desenho do trabalho e dos processos** (*rethinking the design of work*).

O OpsFlow nasce exatamente nessa interseção: **engenharia de software aplicada à estruturação, simulação, visualização e automação de processos**.

---

## 3. Diferenciação em Relação a BPM Tradicionais

Ferramentas tradicionais de BPM e diagramação — como **Bizagi**, **Draw.io** ou **Lucidchart** — tratam o processo como um **desenho estático de caixinhas e setas**:
- O diagrama serve para documentação, mas fica desconectado da execução real do dia a dia.
- Olhar um fluxograma cheio de blocos e conectores não transmite senso imediato de **fluxo, fila, tempo parado ou gargalo em formação** — e não permite testar o impacto de uma mudança antes de aplicá-la.

### A abordagem do OpsFlow (Digital Twin de Processos)
O OpsFlow modela, simula e acompanha processos como um **Digital Twin arquitetônico e limpo** (e **não** como uma estética pesada de fábrica industrial):
- Cada **fase** do processo é representada como um **bloco/plataforma arquitetônica isométrica** conectada por **trilhas luminosas de fluxo** cuja cor comunica imediatamente a saúde operacional (verde/ciano saudável, âmbar atenção/retrabalho, vermelho gargalo/SLA estourado).
- Cada **caso** (cliente, demanda, pedido, ticket) tem identidade própria (`#ID`, cliente, prioridade, faixa, tempo parado e histórico) e desliza suavemente sobre a trilha luminosa entre etapas quando ocorre uma transição.
- Mesmo **antes de existir qualquer dado real em produção**, o usuário pode rodar o processo em **Modo Simulação ("What-If")**, testar cenários e ver o gargalo se formando antes de publicar a mudança.

---

## 4. Dois Modos Operacionais de Primeira Classe

Para refletir o uso real de um gestor sem confundir operação diária com projeção acelerada, o OpsFlow separa explicitamente dois modos no topo da interface:

### 4.1 Modo `Ao Vivo` (Operação Real — Padrão do Dia a Dia)
- É a visão que o gestor abre pela manhã para acompanhar a operação real no ritmo **1:1 (tempo real)**.
- Mostra os **clientes/casos efetivamente parados em cada etapa** (ex.: 3 clientes na Triagem Comercial há 1–2 dias, 2 na Validação Técnica, 5 no Go-Live), com cronômetros de espera reais e alertas imediatos de **onde o gargalo está nascendo agora** (fila por etapa, tempo médio parado e caso mais antigo).
- Permite ações operacionais diretas ao selecionar um caso (`Avançar etapa`, `Devolver / Retrabalho`, `Novo caso`), animando suavemente o deslocamento daquele caso específico na trilha luminosa e atualizando KPIs, minimapa e histórico `CaseEvent` em tempo real.

### 4.2 Modo `Simulação What-If` (Projeção Acelerada Assistida por IA)
- Sandbox isolado com controle de velocidade calma (`0,1x`, `0,25x` padrão, `0,5x`, `1x`, `2x`), taxa de chegada (casos/dia) e injeção interativa de mudanças estruturais (ex.: inserir etapa de `Pré-Aprovação` antes de uma fase crítica, alterar capacidade ou taxa de retrabalho).
- O **motor matemático determinístico** projeta dias ou semanas de impacto em segundos, comparando **Antes vs. Depois** (Lead Time, fila, ocupação e violações de SLA), enquanto o **Copiloto de IA** diagnostica o gargalo e oferece remodelagens aplicáveis em 1 clique.

---

## 5. Caso de Uso Principal (Jornada End-to-End)

Esta é a jornada central do produto, documentada passo a passo para alinhar design, backend, simulação e frontend:

1. **Criação por texto livre assistida por IA (`DRAFT`):**
   - O usuário descreve o processo desejado em linguagem natural (ex.: *"Onboarding de novo cliente B2B com triagem comercial, validação técnica e go-live"*).
   - A IA gera uma estrutura validada (via **Zod Structured Outputs**) contendo as **fases**, **SLAs sugeridos**, **capacidade estimada** e **transições válidas** (incluindo ramificações de aprovação, bypass condicional e rejeição/retrabalho), salvando o processo em estado **`DRAFT`**.
2. **Validação em Modo Simulação (`What-If`) sem dados reais:**
   - Antes de publicar o processo ou cadastrar qualquer demanda real, o usuário ativa o **Modo Simulação**.
   - O Digital Twin passa a executar **casos sintéticos** percorrendo as trilhas entre etapas em velocidade controlada.
3. **Injeção interativa de gargalo ("What-If"):**
   - Com a simulação ativa, o usuário interage diretamente com o fluxo — por exemplo, **adicionando uma etapa de pré-aprovação** antes da Validação Técnica, reduzindo capacidade de atendimento ou aumentando a taxa de retrabalho.
   - O **motor matemático determinístico** recalcula em tempo real o **Lead Time total**, o **Cycle Time por fase**, o **tamanho da fila**, o **tempo médio parado** e os **alertas de SLA**, acendendo o alerta visual na etapa afetada.
4. **Diagnóstico e proposta de remodelagem pela IA:**
   - O Copiloto de IA lê as métricas reais geradas pelo motor determinístico, **diagnostica onde e por que o fluxo travou** e propõe ajustes concretos de remodelagem com impacto estimado (ex.: aplicar pré-aprovação apenas para contratos de Alto Valor — 30% do volume — ou adicionar +1 aprovador), comparando *antes vs. depois*.
5. **Publicação para operação real (`ACTIVE` — Modo `Ao Vivo`):**
   - Satisfeito com o desenho validado na simulação, o usuário publica o processo do estado **`DRAFT`** para **`ACTIVE`**.
   - A partir desse momento, o mesmo Digital Twin opera em **Modo `Ao Vivo`**, refletindo **casos reais** persistidos no PostgreSQL e auditados via `CaseEvent`.

---

## 6. Direção Visual e Design System

A identidade visual do OpsFlow adota uma linguagem de **Digital Twin executivo e arquitetônico**, inspirada em dashboards espaciais modernos (referências validadas: *Stockly*, *OptivionAi*, *Navix 3D Glass* e *Shipments Tracking*):

### Princípios visuais obrigatórios
- **Palco espacial integrado sem borda dura:** o palco isométrico se funde suavemente ao fundo da página (sem parecer um iframe ou caixa recortada), cercado por painéis HUD flutuantes leves em vidro fosco (*glassmorphism* sutil).
- **Renderização progressiva (SVG Isométrico primeiro → Three.js depois):** o palco nasce com um renderer **SVG isométrico vetorial** sobre estado real (entregando nitidez de vitrine e zero complexidade WebGL na primeira entrega), com **Three.js / React Three Fiber** plugado posteriormente atrás da mesma interface `StageRenderer`.
- **Estética de processo, não industrial pesada:** volumes arquitetônicos limpos (bases claras/champanhe ou vidro translúcido), tipografia nítida com `tabular-nums` em todas as métricas e cronômetros, e **cor usada estritamente como sinal operacional** (cenário neutro/desaturado exceto o que está selecionado, ativo ou em alerta).
- **Dois temas oficiais:**
  - **`Studio Claro` (padrão):** fundo claro quente/areia suave com iluminação limpa, sombras suaves, cards brancos translúcidos, balões ancorados direto nas etapas e painel lateral direito para o **Copiloto de IA** (inspiração *Stockly* + *OptivionAi*).
  - **`3D Glass Escuro` (opcional):** grade arquitetônica escura com volumes em vidro translúcido onde apenas a etapa selecionada ou em gargalo acende com borda luminosa e alertas `!` flutuantes (inspiração *Navix 3D Glass*).
- **Trilhas luminosas de fluxo:** conexões entre etapas com luz direcional indicando saúde, retrabalho (arco de retorno) e bypass condicional, acompanhadas de uma **linha do tempo de eventos das últimas 24h** na base do palco (inspiração *OptivionAi*).

### Duas vistas integradas (Macro ↔ Zoom no Caso)
1. **Visão Macro do Gestor (3-Second Scan):**
   - **Topo:** barra flutuante compacta (processo, chave `Ao Vivo | Simulação What-If`, tema `Studio Claro | 3D Glass`, ações de cenário).
   - **Esquerda:** filtro de camadas (`Fluxo principal`, `Retrabalho`, `Alertas !`) e feed cronológico **`Atividade de Hoje`**.
   - **Centro:** palco isométrico em tela cheia com balões ancorados por etapa (`fila · tempo parado`), alertas `!` nos gargalos e linha do tempo de 24h na base.
   - **Direita:** **Minimapa 2D** com selo `Live` + ocupação por etapa e card do **Copiloto de IA** com sugestões de remodelagem clicáveis e ganho estimado (`-74% Lead Time`, `-58% fila`).
   - **Base:** 3 cards executivos (Eficiência/Vazão com sparkline, Tempo Médio Parado / Lead Time, Saúde do SLA) + faixa horizontal **`Casos Críticos Primeiro`** ordenada por urgência.
2. **Zoom no Caso Individual (inspiração *Shipments Tracking*):**
   - Ao clicar em um caso (no palco ou na lista), o foco destaca o caso em cor viva sobre o cenário neutro, exibindo ficha do cliente, responsável e telemetria lateral, além de uma **Barra Horizontal de Jornada** na base com progresso (`%`), ETA, marcos por etapa com timestamps e botões de ação direta (`Avançar etapa`, `Devolver / Retrabalho`).

---

## 7. Funcionalidades-Chave e Arquitetura de Domínio

### 7.1 Modelagem Estruturada do Processo (Grafo com Ramificações)
- **Processos:** fluxos operacionais isolados por organização (**multi-tenant**), com ciclo de vida explícito (`DRAFT` → `ACTIVE` → `ARCHIVED`).
- **Fases:** etapas do processo com `order`, **SLA (em horas)**, capacidade de simulação, tempo médio estimado e indicação de fase terminal.
- **Transições (`PhaseTransition`):** arestas explícitas do grafo (`fromPhaseId`, `toPhaseId`, `condition`/`label`), permitindo **ramificações, aprovações condicionais, bypass e fluxos de rejeição/retrabalho** (não apenas listas lineares).
- **Passos (Steps):** ações, checklists ou gatilhos executados dentro de uma fase.
- **Casos (Cases):** instâncias vivas que percorrem o processo, carregando código curto (`#ID`), cliente/título, prioridade, faixa/tier, responsável, status, metadados em JSON e histórico auditável de eventos (`CaseEvent`).

### 7.2 Separação Estrita: Motor Determinístico vs. Copiloto de IA
Para garantir rigor de engenharia e previsibilidade, a simulação separa estritamente **cálculo** de **assistência cognitiva**:
- **Motor Matemático Determinístico (TypeScript):** responsável exclusivo por calcular Lead Time, Cycle Time, tempo médio parado em fila, utilização da etapa e violações de SLA a partir de parâmetros explícitos (taxa de chegada, tempo de processamento por fase, capacidade/atendentes, regras de bypass e taxa de retrabalho). **O LLM nunca inventa ou "chuta" números de Lead Time.**
- **Copiloto de IA (Structured Outputs + Diagnóstico):** responsável por:
  1. Converter a descrição em texto livre do usuário em um grafo inicial de fases, transições e SLAs sugeridos.
  2. Sugerir parâmetros realistas de simulação para o domínio descrito.
  3. Ler o resultado do motor determinístico, explicar o gargalo em linguagem objetiva de gestor e propor remodelagens comparáveis (*antes vs. depois*).

### 7.3 Métricas, Automações e Camada de IA Operacional
- **Métricas operacionais reais:** fila por etapa, tempo médio parado, caso mais antigo, Lead Time, Cycle Time por fase, vazão (throughput) e alertas de violação de SLA.
- **Motor de automações assíncronas:** filas com retry, backoff exponencial, idempotência, Dead Letter Queue (DLQ) e webhooks assinados com HMAC.
- **Camada de IA em produção:** nós de classificação/roteamento de casos com saída estruturada validada (**Zod Structured Outputs**), pausa para aprovação humana (**Human-in-the-loop**), auditoria de custo/latência e suíte de avaliações (**Evals**) no CI.

---

## 8. Stack Técnica Decidida

| Camada | Tecnologia | Papel no Projeto |
| :--- | :--- | :--- |
| **Arquitetura do Repo** | Monorepo (`apps/api` + `apps/web`) | Separação clara entre backend e frontend com scripts e CI unificados |
| **Backend** | **NestJS** + TypeScript (strict) | Arquitetura modular, injeção de dependência, DTOs/ValidationPipe, Guards, máquina de estados e motor determinístico de simulação |
| **Frontend** | **Next.js** (App Router) + TypeScript + Tailwind CSS | Interface executiva (`Studio Claro` + `3D Glass`), HUD flutuante, builder de processos, modos `Ao Vivo` / `What-If` e host do palco |
| **Renderização do Palco (Padrão Inicial)** | **SVG Isométrico Vetorial** (contrato `StageRenderer`) | Primeira entrega do Digital Twin operando sobre estado real, com nitidez tipográfica, balões ancorados e zero complexidade WebGL |
| **Renderização 3D (Camada Trocável)** | **Three.js** + **React Three Fiber** (`@react-three/fiber`, `@react-three/drei`) | Plugado posteriormente atrás da mesma interface `StageRenderer`, somente após o grafo e a simulação estarem sólidos |
| **Banco de Dados** | **PostgreSQL 16** + **Prisma ORM** | Persistência relacional multi-tenant (`Organization`, `User`, `Process`, `Phase`, `PhaseTransition`, `Case`, `CaseEvent`) |
| **Filas e Cache** | **Redis 7** (+ BullMQ na Release 2) | Processamento assíncrono de automações, retentativas e suporte a eventos em tempo real |
| **Infra Local e CI** | **Docker Compose** + **GitHub Actions** | Ambiente reproduzível em 1 comando + pipeline de lint, typecheck, build e testes (Jest/Supertest) |

---

## 9. Decisão Arquitetural: SVG Isométrico Primeiro + Three.js como Camada Trocável (e Por que Não Unity)

A decisão de começar pelo **SVG isométrico sobre estado real** e manter **Three.js / React Three Fiber** como uma camada de renderização trocável atrás da mesma interface `StageRenderer` — descartando **Unity** — segue critérios práticos de engenharia e mitigação de risco:

1. **Redução drástica de risco na primeira entrega:** o protótipo visual aprovado já validou que o palco isométrico vetorial entrega clareza executiva imediata em ambos os temas (`Studio Claro` e `3D Glass`), sem risco de travar o projeto em iluminação, câmera, shaders ou performance de WebGL antes mesmo de o motor de processos funcionar.
2. **Desacoplamento real via contrato `StageRenderer`:** toda a inteligência (grafo de fases/transições, máquina de estados, modo `Ao Vivo`, simulação `What-If`, seleção de caso e telemetria) vive fora do renderer. O palco apenas recebe `graph`, `cases`, `mode`, `theme`, `selectedCaseId` e emite eventos de interação (`onSelectPhase`, `onSelectCase`).
3. **Upgrade limpo para 3D real no momento certo:** quando o grafo, o modo `Ao Vivo` e a simulação `What-If` já estiverem testados e sólidos em produção, o renderer **Three.js / React Three Fiber** entra atrás da mesma interface `StageRenderer`, adicionando câmera orbital, `ContactShadows` e materiais de vidro sem reescrever regra de negócio ou estado.
4. **Por que não Unity:** Unity (WebGL) traz builds pesados, pipeline de exportação complexo e curva de aprendizado em C#/engine que desviaria meses do foco principal — **arquitetura backend em NestJS, modelagem multi-tenant e engenharia de workflows**.

---

## 10. Desafio Técnico Principal: Sincronização Grafo ↔ Palco em Tempo Real

O coração técnico do OpsFlow está em manter o **modelo lógico do processo (grafo + máquina de estados)** perfeitamente sincronizado com o **Digital Twin em tempo real** (seja no renderer SVG isométrico ou no renderer Three.js), suportando tanto o **Modo `Ao Vivo`** quanto o **Modo `Simulação What-If`** sem acoplar regra de negócio à camada visual.

### Princípios arquiteturais para resolver esse desafio
- **Backend como única fonte de verdade (Single Source of Truth):** o palco nunca decide se um caso pode avançar de fase. Toda transição real passa pela máquina de estados no NestJS, é validada contra `PhaseTransition`, persistida no PostgreSQL e registrada em `CaseEvent`.
- **Contrato único `StageRenderer`:** o backend entrega a topologia do processo (nós = fases, arestas = transições válidas com condições, posições/ordem) e o snapshot atual dos casos. Tanto o renderer SVG isométrico quanto o futuro renderer Three.js consomem exatamente esse mesmo contrato determinístico.
- **Isolamento estrito entre `Ao Vivo` e `Simulação What-If`:** a simulação reutiliza o **mesmo contrato de grafo e o mesmo formato de eventos** da operação real, mas roda em sandbox/memória com casos sintéticos e alterações hipotéticas (como injeção de uma fase de pré-aprovação ou mudança de capacidade), sem jamais contaminar os dados reais no PostgreSQL.
- **Propagação em tempo real por eventos (SSE / WebSocket):** cada transição confirmada (real ou simulada) emite um evento tipado (`case.created`, `case.moved`, `case.sla_breached`, `case.completed`). O frontend consome o stream e dispara a animação suave do caso sobre a trilha correspondente.
- **Reconciliação e resiliência:** em caso de reconexão de rede ou eventos fora de ordem, o cliente reconcilia a cena a partir do estado canônico da API (usando timestamps/versões de evento), evitando "casos fantasmas" ou dessincronização visual.
- **Separação entre estado de domínio e estado de animação:** o estado de domínio reflete onde o caso *está*; o estado de animação interpola suavemente o deslocamento físico do token entre a fase de origem e a fase de destino em segundos reais (desacoplado da velocidade do relógio da simulação).

---

## 11. Roadmap Sugerido (Ordem Estrita de Execução)

> **Regra de foco:** não avançar para Three.js/R3F ou IA antes de fechar 100% a Release 1 em NestJS com testes HTTP passando — e consolidar o grafo + simulação primeiro sobre o palco SVG isométrico.

### Fase 0 — Fundação de Infraestrutura *(Grok Build)*
- Monorepo (`apps/api` NestJS + `apps/web` Next.js App Router + Tailwind CSS).
- `docker-compose.yml` com PostgreSQL 16 e Redis 7.
- Prisma configurado com schema multi-tenant inicial (`Organization`, `User`, `Process`, `Phase`, `Case`, `CaseEvent`) e migration inicial.
- Endpoint `GET /health` com testes unitário e HTTP (Supertest) + GitHub Actions CI.
- Base limpa do `apps/web` já estruturada com a interface trocável `StageRenderer` e shell inicial do palco em **SVG isométrico** (sem dependência de Three.js/R3F nesta fase).

### Release 1 — Core de Negócio *(construção hands-on no Cursor para domínio de NestJS)*
- **`AuthModule`:** autenticação JWT, Guards, decorator `@CurrentUser` e isolamento estrito por `organizationId`.
- **`ProcessesModule`:** CRUD de processos (`DRAFT` / `ACTIVE`), fases (com ordem, capacidade e SLA) e tabela `PhaseTransition` para suportar ramificações, bypass e rejeições.
- **`CasesModule`:** criação e movimentação de casos com máquina de estados validada e gravação automática de `CaseEvent`.
- Cobertura de testes HTTP (Supertest) nos fluxos críticos de isolamento multi-tenant e transições inválidas.

### Release 2A — Digital Twin em SVG Isométrico, Modos `Ao Vivo` / `What-If` e Automações
- Stream de eventos em tempo real (**SSE ou WebSocket**) conectando transições da API ao frontend.
- **Palco em SVG Isométrico (`StageRenderer` padrão):** plataformas arquitetônicas por fase, trilhas luminosas, balões ancorados, zoom no caso com barra de jornada e temas `Studio Claro` + `3D Glass`, operando sobre estado real.
- **Modo `Ao Vivo` + Modo `Simulação What-If`:** motor determinístico em TypeScript com casos sintéticos, inserção interativa de gargalos (ex.: etapa de pré-aprovação) e recálculo instantâneo de Lead Time, fila, tempo parado e SLA.
- Builder visual para criação e ajuste de fases/transições.
- Painel executivo com métricas reais (fila por etapa, tempo médio parado, Lead Time, Cycle Time e linha do tempo de eventos 24h).
- Motor assíncrono de automações com **BullMQ + Redis** (idempotência, retry/backoff, DLQ e webhooks assinados com HMAC).

### Release 2B — Camada de Renderização 3D Trocável (Three.js / React Three Fiber)
- Implementação do renderer **Three.js + React Three Fiber** por trás da mesma interface `StageRenderer` (iluminação de estúdio, `ContactShadows`, materiais foscos/vidro, câmera orbital e trilhas luminosas), ativável sobre o grafo e a simulação já validados na Release 2A.

### Release 3 — Camada de IA em Produção e Copiloto de Remodelagem
- **Geração de Processo por Texto Livre:** usuário descreve o processo em linguagem natural e a IA gera fases, transições e SLAs em `DRAFT` via **Zod Structured Outputs**.
- **Copiloto de Simulação e Remodelagem:** IA lê os resultados do motor determinístico, diagnostica gargalos no painel lateral e propõe alternativas de desenho (*antes vs. depois*) com ganho estimado aplicáveis em 1 clique antes da publicação em `ACTIVE`.
- Nó de IA para classificação e roteamento automático de casos com pausa para revisão humana (**Human-in-the-loop**).
- Logs de auditoria, latência e custo por execução + suíte de **Evals** integrada ao CI.

---

## 12. Contexto de Portfólio

- **Projeto 100% pessoal e público:** o OpsFlow é um projeto autoral para o portfólio público de Thiago Moreira (`github.com/codingwiththi/OpsFlow`), **sem vínculo corporativo** e sem dados ou código proprietário de nenhuma empresa.
- **Objetivo profissional:** consolidar engenharia de software em **nível Pleno** (arquitetura backend em NestJS, modelagem multi-tenant, testes automatizados, mensageria e observabilidade) e construir um caso técnico concreto na trilha de **Engenharia de Automação de Processos e Workflows com IA**.
- **Critério de qualidade:** cada release prioriza código limpo, histórico de PRs organizado, decisões arquiteturais documentadas e ambiente local reproduzível — funcionando tanto como produto demonstrável quanto como prova técnica de engenharia.
