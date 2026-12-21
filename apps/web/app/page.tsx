'use client';

import { useState } from 'react';
import { HealthStatus } from '@/components/HealthStatus';
import { StageRenderer } from '@/components/stage/StageRenderer';
import { demoCases, demoGraph } from '@/lib/demo-stage';
import type { StageMode, StageTheme } from '@/lib/stage/types';

export default function HomePage() {
  const [mode, setMode] = useState<StageMode>('live');
  const [theme, setTheme] = useState<StageTheme>('studio');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null);

  const selectedCase = demoCases.find((item) => item.id === selectedCaseId);
  const selectedPhase = demoGraph.phases.find((phase) => phase.id === selectedPhaseId);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.22em] text-stone-500 uppercase">OpsFlow</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">
            Fundação do Digital Twin
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
            Palco em SVG isométrico atrás do contrato StageRenderer. A operação real e a
            simulação What-If entram nas próximas releases; aqui o shell já recebe grafo,
            casos, modo e tema.
          </p>
        </div>
        <HealthStatus />
      </header>

      <section className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-full border border-stone-200 bg-white/70 p-1 text-sm">
          <button
            type="button"
            className={`rounded-full px-3 py-1 ${mode === 'live' ? 'bg-stone-900 text-white' : 'text-stone-600'}`}
            onClick={() => setMode('live')}
          >
            Ao Vivo
          </button>
          <button
            type="button"
            className={`rounded-full px-3 py-1 ${mode === 'what-if' ? 'bg-stone-900 text-white' : 'text-stone-600'}`}
            onClick={() => setMode('what-if')}
          >
            What-If
          </button>
        </div>
        <div className="flex rounded-full border border-stone-200 bg-white/70 p-1 text-sm">
          <button
            type="button"
            className={`rounded-full px-3 py-1 ${theme === 'studio' ? 'bg-stone-900 text-white' : 'text-stone-600'}`}
            onClick={() => setTheme('studio')}
          >
            Studio Claro
          </button>
          <button
            type="button"
            className={`rounded-full px-3 py-1 ${theme === 'glass' ? 'bg-stone-900 text-white' : 'text-stone-600'}`}
            onClick={() => setTheme('glass')}
          >
            3D Glass
          </button>
        </div>
      </section>

      <section
        className={`rounded-[32px] p-4 ${theme === 'glass' ? 'bg-[#10141c]' : 'bg-white/25'}`}
      >
        <StageRenderer
          graph={demoGraph}
          cases={demoCases}
          mode={mode}
          theme={theme}
          selectedCaseId={selectedCaseId}
          onSelectPhase={setSelectedPhaseId}
          onSelectCase={(caseId) => {
            setSelectedCaseId(caseId);
            const found = demoCases.find((item) => item.id === caseId);
            if (found) {
              setSelectedPhaseId(found.currentPhaseId);
            }
          }}
        />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-3xl border border-white/70 bg-white/70 p-5 shadow-sm backdrop-blur">
          <h2 className="text-sm font-medium text-stone-500">Seleção atual</h2>
          <p className="mt-2 text-lg text-stone-900">
            {selectedCase
              ? `${selectedCase.code} · ${selectedCase.title}`
              : 'Nenhum caso selecionado'}
          </p>
          <p className="mt-1 text-sm text-stone-600">
            {selectedPhase
              ? `Fase em foco: ${selectedPhase.name}`
              : 'Clique em uma plataforma ou em um caso no palco.'}
          </p>
        </article>
        <article className="rounded-3xl border border-white/70 bg-white/70 p-5 shadow-sm backdrop-blur">
          <h2 className="text-sm font-medium text-stone-500">Contrato StageRenderer</h2>
          <p className="mt-2 text-sm leading-6 text-stone-600">
            graph, cases, mode (`live` | `what-if`), theme (`studio` | `glass`),
            selectedCaseId, onSelectPhase e onSelectCase. Three.js permanece fora desta
            fase.
          </p>
        </article>
      </section>
    </main>
  );
}
