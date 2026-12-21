import type { StageCase, StageGraph } from '@/lib/stage/types';

export const demoGraph: StageGraph = {
  processId: 'demo-onboarding',
  processName: 'Onboarding B2B',
  phases: [
    { id: 'phase-triage', name: 'Triagem Comercial', order: 0, queueCount: 2 },
    { id: 'phase-tech', name: 'Validação Técnica', order: 1, queueCount: 1 },
    { id: 'phase-golive', name: 'Go-Live', order: 2, queueCount: 1 },
  ],
  transitions: [
    {
      id: 't-triage-tech',
      fromPhaseId: 'phase-triage',
      toPhaseId: 'phase-tech',
      label: 'Aprovar',
      kind: 'forward',
    },
    {
      id: 't-tech-golive',
      fromPhaseId: 'phase-tech',
      toPhaseId: 'phase-golive',
      label: 'Publicar',
      kind: 'forward',
    },
    {
      id: 't-tech-triage',
      fromPhaseId: 'phase-tech',
      toPhaseId: 'phase-triage',
      label: 'Retrabalho',
      kind: 'rework',
    },
  ],
};

export const demoCases: StageCase[] = [
  {
    id: 'case-1042',
    code: '#1042',
    title: 'Acme Logística',
    currentPhaseId: 'phase-triage',
    priority: 'HIGH',
  },
  {
    id: 'case-1048',
    code: '#1048',
    title: 'Norte Saúde',
    currentPhaseId: 'phase-triage',
    priority: 'MEDIUM',
  },
  {
    id: 'case-1051',
    code: '#1051',
    title: 'Vértice Energia',
    currentPhaseId: 'phase-tech',
    priority: 'CRITICAL',
  },
  {
    id: 'case-1033',
    code: '#1033',
    title: 'Lumen Bank',
    currentPhaseId: 'phase-golive',
    priority: 'LOW',
  },
];
