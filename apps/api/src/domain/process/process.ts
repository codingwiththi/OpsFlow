import {
  ConflictError,
  DuplicatePhaseOrderError,
  InvalidGraphError,
  NotFoundError,
} from '../shared/domain-error';
import { assertProcessCanPublish } from './process-graph';
import { assertTransitionConditionUnsupported } from './transition-condition';

export type ProcessStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export type ProcessPhase = {
  id: string;
  name: string;
  order: number;
  slaHours: number | null;
  capacity: number | null;
  estimatedHours: number | null;
  isTerminal: boolean;
};

export type ProcessTransition = {
  id: string;
  fromPhaseId: string;
  toPhaseId: string;
  label: string | null;
  condition: string | null;
};

export type ProcessProps = {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  status: ProcessStatus;
  phases: ProcessPhase[];
  transitions: ProcessTransition[];
};

export class Process {
  private constructor(private props: ProcessProps) {}

  static rehydrate(props: ProcessProps): Process {
    return new Process({
      ...props,
      phases: [...props.phases],
      transitions: [...props.transitions],
    });
  }

  get id(): string {
    return this.props.id;
  }

  get organizationId(): string {
    return this.props.organizationId;
  }

  get status(): ProcessStatus {
    return this.props.status;
  }

  get phases(): readonly ProcessPhase[] {
    return this.props.phases;
  }

  get transitions(): readonly ProcessTransition[] {
    return this.props.transitions;
  }

  snapshot(): ProcessProps {
    return {
      ...this.props,
      phases: [...this.props.phases],
      transitions: [...this.props.transitions],
    };
  }

  rename(name?: string, description?: string | null): void {
    this.assertDraftForGraphEdit();
    if (name !== undefined) {
      this.props.name = name;
    }
    if (description !== undefined) {
      this.props.description = description;
    }
  }

  assertDraftForGraphEdit(): void {
    if (this.props.status !== 'DRAFT') {
      throw new ConflictError(
        'O grafo só pode ser alterado enquanto o processo está em DRAFT',
      );
    }
  }

  assertCanDelete(caseCount: number): void {
    this.assertDraftForGraphEdit();
    if (caseCount > 0) {
      throw new ConflictError(
        'Não é possível excluir um processo que já possui casos',
      );
    }
  }

  publish(): void {
    if (this.props.status !== 'DRAFT') {
      throw new ConflictError('Somente processos em DRAFT podem ser publicados');
    }

    assertProcessCanPublish(this.props.phases, this.props.transitions);
    this.props.status = 'ACTIVE';
  }

  archive(): void {
    if (this.props.status !== 'ACTIVE') {
      throw new ConflictError('Somente processos ACTIVE podem ser arquivados');
    }

    this.props.status = 'ARCHIVED';
  }

  assertCanOpenCase(): ProcessPhase {
    if (this.props.status !== 'ACTIVE') {
      throw new ConflictError('Casos só podem ser abertos em processos ACTIVE');
    }

    const start = [...this.props.phases].sort((a, b) => a.order - b.order)[0];
    if (!start) {
      throw new ConflictError('Processo ACTIVE sem fase inicial');
    }

    return start;
  }

  requirePhase(phaseId: string): ProcessPhase {
    const phase = this.props.phases.find((item) => item.id === phaseId);
    if (!phase) {
      throw new NotFoundError('Fase não encontrada');
    }
    return phase;
  }

  addPhase(input: {
    name: string;
    order: number;
    slaHours?: number | null;
    capacity?: number | null;
    estimatedHours?: number | null;
    isTerminal?: boolean;
  }): void {
    this.assertDraftForGraphEdit();
    if (this.props.phases.some((phase) => phase.order === input.order)) {
      throw new DuplicatePhaseOrderError();
    }

    this.props.phases.push({
      id: '',
      name: input.name,
      order: input.order,
      slaHours: input.slaHours ?? null,
      capacity: input.capacity ?? null,
      estimatedHours: input.estimatedHours ?? null,
      isTerminal: input.isTerminal ?? false,
    });
  }

  updatePhase(
    phaseId: string,
    input: {
      name?: string;
      order?: number;
      slaHours?: number | null;
      capacity?: number | null;
      estimatedHours?: number | null;
      isTerminal?: boolean;
    },
  ): void {
    this.assertDraftForGraphEdit();
    const phase = this.requirePhase(phaseId);

    if (
      input.order !== undefined &&
      this.props.phases.some(
        (item) => item.id !== phaseId && item.order === input.order,
      )
    ) {
      throw new DuplicatePhaseOrderError();
    }

    if (input.name !== undefined) phase.name = input.name;
    if (input.order !== undefined) phase.order = input.order;
    if (input.slaHours !== undefined) phase.slaHours = input.slaHours;
    if (input.capacity !== undefined) phase.capacity = input.capacity;
    if (input.estimatedHours !== undefined) {
      phase.estimatedHours = input.estimatedHours;
    }
    if (input.isTerminal !== undefined) phase.isTerminal = input.isTerminal;
  }

  removePhase(phaseId: string): void {
    this.assertDraftForGraphEdit();
    this.requirePhase(phaseId);
    this.props.phases = this.props.phases.filter((phase) => phase.id !== phaseId);
    this.props.transitions = this.props.transitions.filter(
      (transition) =>
        transition.fromPhaseId !== phaseId && transition.toPhaseId !== phaseId,
    );
  }

  addTransition(input: {
    fromPhaseId: string;
    toPhaseId: string;
    label?: string | null;
    condition?: string | null;
  }): void {
    this.assertDraftForGraphEdit();
    assertTransitionConditionUnsupported(input.condition);

    if (input.fromPhaseId === input.toPhaseId) {
      throw new InvalidGraphError('Transição não pode ligar a fase a si mesma');
    }

    this.requirePhase(input.fromPhaseId);
    this.requirePhase(input.toPhaseId);

    const exists = this.props.transitions.some(
      (transition) =>
        transition.fromPhaseId === input.fromPhaseId &&
        transition.toPhaseId === input.toPhaseId,
    );
    if (exists) {
      throw new ConflictError('Esta transição já existe');
    }

    this.props.transitions.push({
      id: '',
      fromPhaseId: input.fromPhaseId,
      toPhaseId: input.toPhaseId,
      label: input.label ?? null,
      condition: null,
    });
  }

  removeTransition(transitionId: string): void {
    this.assertDraftForGraphEdit();
    const transition = this.props.transitions.find(
      (item) => item.id === transitionId,
    );
    if (!transition) {
      throw new NotFoundError('Transição não encontrada');
    }

    this.props.transitions = this.props.transitions.filter(
      (item) => item.id !== transitionId,
    );
  }

  findTransition(fromPhaseId: string, toPhaseId: string): ProcessTransition | null {
    return (
      this.props.transitions.find(
        (transition) =>
          transition.fromPhaseId === fromPhaseId &&
          transition.toPhaseId === toPhaseId,
      ) ?? null
    );
  }
}
