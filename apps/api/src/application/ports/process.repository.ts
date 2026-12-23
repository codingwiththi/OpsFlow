import type { Process } from '../../domain/process/process';

export type ProcessView = {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

export type PhaseView = {
  id: string;
  processId: string;
  name: string;
  order: number;
  slaHours: number | null;
  capacity: number | null;
  estimatedHours: number | null;
  isTerminal: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type TransitionView = {
  id: string;
  processId: string;
  fromPhaseId: string;
  toPhaseId: string;
  label: string | null;
  condition: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ProcessDetailView = ProcessView & {
  phases: PhaseView[];
  transitions: TransitionView[];
};

export interface ProcessRepository {
  create(input: {
    organizationId: string;
    name: string;
    description?: string;
  }): Promise<ProcessView>;
  list(organizationId: string): Promise<ProcessView[]>;
  findDetail(
    organizationId: string,
    processId: string,
  ): Promise<ProcessDetailView | null>;
  findAggregate(
    organizationId: string,
    processId: string,
  ): Promise<Process | null>;
  lockById(organizationId: string, processId: string): Promise<Process>;
  saveStatusAndMeta(process: Process): Promise<ProcessView | ProcessDetailView>;
  countCases(organizationId: string, processId: string): Promise<number>;
  delete(processId: string): Promise<void>;
  createPhase(
    processId: string,
    input: {
      name: string;
      order: number;
      slaHours?: number;
      capacity?: number;
      estimatedHours?: number;
      isTerminal?: boolean;
    },
  ): Promise<PhaseView>;
  updatePhase(
    phaseId: string,
    input: {
      name?: string;
      order?: number;
      slaHours?: number;
      capacity?: number;
      estimatedHours?: number;
      isTerminal?: boolean;
    },
  ): Promise<PhaseView>;
  deletePhase(phaseId: string): Promise<void>;
  createTransition(
    processId: string,
    input: {
      fromPhaseId: string;
      toPhaseId: string;
      label?: string;
    },
  ): Promise<TransitionView>;
  findTransition(
    processId: string,
    transitionId: string,
  ): Promise<TransitionView | null>;
  deleteTransition(transitionId: string): Promise<void>;
  findPhase(
    processId: string,
    phaseId: string,
  ): Promise<PhaseView | null>;
}
