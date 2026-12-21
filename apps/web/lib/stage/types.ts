export type StageMode = 'live' | 'what-if';
export type StageTheme = 'studio' | 'glass';

export interface StagePhase {
  id: string;
  name: string;
  order: number;
  queueCount?: number;
  waitingLabel?: string;
}

export interface StageTransition {
  id: string;
  fromPhaseId: string;
  toPhaseId: string;
  label?: string;
  kind?: 'forward' | 'rework' | 'bypass';
}

export interface StageGraph {
  processId?: string;
  processName?: string;
  phases: StagePhase[];
  transitions: StageTransition[];
}

export interface StageCase {
  id: string;
  code: string;
  title: string;
  currentPhaseId: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface StageRendererProps {
  graph: StageGraph;
  cases: StageCase[];
  mode: StageMode;
  theme: StageTheme;
  selectedCaseId: string | null;
  onSelectPhase: (phaseId: string) => void;
  onSelectCase: (caseId: string) => void;
}
