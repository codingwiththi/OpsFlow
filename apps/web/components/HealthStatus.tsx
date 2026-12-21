'use client';

import { useEffect, useState } from 'react';

interface HealthReport {
  status: 'ok' | 'degraded';
  app: { status: 'ok' };
  db: { status: 'up' | 'down' };
  timestamp: string;
}

type ConnectionState =
  | { kind: 'loading' }
  | { kind: 'offline'; message: string }
  | { kind: 'ready'; report: HealthReport };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export function HealthStatus() {
  const [state, setState] = useState<ConnectionState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch(`${API_URL}/health`, { cache: 'no-store' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const report = (await response.json()) as HealthReport;
        if (!cancelled) {
          setState({ kind: 'ready', report });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            kind: 'offline',
            message:
              error instanceof Error
                ? error.message
                : 'Não foi possível conectar à API',
          });
        }
      }
    }

    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 8000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const label =
    state.kind === 'loading'
      ? 'Consultando /health…'
      : state.kind === 'offline'
        ? `API offline · ${state.message}`
        : state.report.status === 'ok'
          ? 'API online · banco up'
          : 'API degradada · banco down';

  const tone =
    state.kind === 'ready' && state.report.status === 'ok'
      ? 'bg-emerald-500'
      : state.kind === 'ready'
        ? 'bg-amber-500'
        : 'bg-stone-400';

  return (
    <div className="flex items-center gap-3 rounded-full border border-white/60 bg-white/70 px-4 py-2 text-sm shadow-sm backdrop-blur">
      <span className={`h-2.5 w-2.5 rounded-full ${tone}`} />
      <span className="tabular-nums text-stone-700">{label}</span>
    </div>
  );
}
