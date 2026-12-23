import {
  ConflictError,
  InvalidTransitionError,
  NotFoundError,
  TransitionConditionConflictError,
} from '../shared/domain-error';
import { hasTransitionCondition } from '../process/transition-condition';
import type { ProcessStatus } from '../process/process';
import type { CaseDomainEvent } from './case-events';

export type CaseStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type CasePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type CaseProps = {
  id: string;
  organizationId: string;
  processId: string;
  currentPhaseId: string;
  assigneeId: string | null;
  code: string;
  title: string;
  clientName: string | null;
  priority: CasePriority;
  tier: string | null;
  status: CaseStatus;
  metadata: Record<string, unknown>;
};

export class Case {
  private readonly events: CaseDomainEvent[] = [];

  private constructor(private props: CaseProps) {}

  static rehydrate(props: CaseProps): Case {
    return new Case({ ...props, metadata: { ...props.metadata } });
  }

  static open(input: {
    organizationId: string;
    processId: string;
    startPhaseId: string;
    actorId: string;
    code: string;
    title: string;
    clientName?: string | null;
    priority?: CasePriority;
    tier?: string | null;
    assigneeId?: string | null;
    metadata?: Record<string, unknown>;
  }): Case {
    const opened = new Case({
      id: '',
      organizationId: input.organizationId,
      processId: input.processId,
      currentPhaseId: input.startPhaseId,
      assigneeId: input.assigneeId ?? null,
      code: input.code,
      title: input.title,
      clientName: input.clientName ?? null,
      priority: input.priority ?? 'MEDIUM',
      tier: input.tier ?? null,
      status: 'OPEN',
      metadata: input.metadata ?? {},
    });

    opened.pendingCreate = {
      actorId: input.actorId,
      processId: input.processId,
      phaseId: input.startPhaseId,
      code: input.code,
    };

    return opened;
  }

  private pendingCreate: {
    actorId: string;
    processId: string;
    phaseId: string;
    code: string;
  } | null = null;

  get id(): string {
    return this.props.id;
  }

  get organizationId(): string {
    return this.props.organizationId;
  }

  get processId(): string {
    return this.props.processId;
  }

  get currentPhaseId(): string {
    return this.props.currentPhaseId;
  }

  get status(): CaseStatus {
    return this.props.status;
  }

  get code(): string {
    return this.props.code;
  }

  snapshot(): CaseProps {
    return { ...this.props, metadata: { ...this.props.metadata } };
  }

  assignId(id: string): void {
    this.props.id = id;
    if (this.pendingCreate) {
      this.events.push({
        type: 'CaseCreated',
        caseId: id,
        organizationId: this.props.organizationId,
        actorId: this.pendingCreate.actorId,
        processId: this.pendingCreate.processId,
        phaseId: this.pendingCreate.phaseId,
        code: this.pendingCreate.code,
      });
      this.pendingCreate = null;
    }
  }

  move(input: {
    actorId: string;
    processStatus: ProcessStatus;
    targetPhaseId: string;
    targetIsTerminal: boolean;
    transition: { id: string; condition: string | null } | null;
    note?: string | null;
  }): void {
    if (input.processStatus !== 'ACTIVE') {
      throw new ConflictError('Casos só se movem em processos ACTIVE');
    }

    if (this.props.status === 'COMPLETED' || this.props.status === 'CANCELLED') {
      throw new ConflictError('Caso encerrado não pode mudar de fase');
    }

    if (!input.transition) {
      throw new InvalidTransitionError(
        'Transição inválida para a fase atual do caso',
      );
    }

    if (hasTransitionCondition(input.transition.condition)) {
      throw new TransitionConditionConflictError();
    }

    if (!input.targetPhaseId) {
      throw new NotFoundError('Fase de destino não encontrada');
    }

    const fromPhaseId = this.props.currentPhaseId;
    this.props.currentPhaseId = input.targetPhaseId;
    this.props.status = input.targetIsTerminal ? 'COMPLETED' : 'IN_PROGRESS';

    this.events.push({
      type: 'CaseMoved',
      caseId: this.props.id,
      organizationId: this.props.organizationId,
      actorId: input.actorId,
      fromPhaseId,
      toPhaseId: input.targetPhaseId,
      transitionId: input.transition.id,
      note: input.note ?? null,
    });

    if (input.targetIsTerminal) {
      this.events.push({
        type: 'CaseCompleted',
        caseId: this.props.id,
        organizationId: this.props.organizationId,
        actorId: input.actorId,
        phaseId: input.targetPhaseId,
      });
    }
  }

  pullEvents(): CaseDomainEvent[] {
    const pulled = [...this.events];
    this.events.length = 0;
    return pulled;
  }
}
