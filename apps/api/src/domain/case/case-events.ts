export type CaseCreated = {
  type: 'CaseCreated';
  caseId: string;
  organizationId: string;
  actorId: string;
  processId: string;
  phaseId: string;
  code: string;
};

export type CaseMoved = {
  type: 'CaseMoved';
  caseId: string;
  organizationId: string;
  actorId: string;
  fromPhaseId: string;
  toPhaseId: string;
  transitionId: string | null;
  note: string | null;
};

export type CaseCompleted = {
  type: 'CaseCompleted';
  caseId: string;
  organizationId: string;
  actorId: string;
  phaseId: string;
};

export type CaseDomainEvent = CaseCreated | CaseMoved | CaseCompleted;

export const CaseEventType = {
  CREATED: 'case.created',
  MOVED: 'case.moved',
  COMPLETED: 'case.completed',
} as const;
