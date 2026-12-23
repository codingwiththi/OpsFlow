import type { Case, CasePriority, CaseStatus } from '../../domain/case/case';

export type CaseView = {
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
  metadata: unknown;
  enteredPhaseAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type CaseDetailView = CaseView & {
  currentPhase: unknown;
  events: Array<{ type: string } & Record<string, unknown>>;
};

export interface CaseRepository {
  insert(opened: Case): Promise<CaseDetailView>;
  list(
    organizationId: string,
    query: { processId?: string; status?: CaseStatus },
  ): Promise<Array<CaseView & { currentPhase: unknown }>>;
  findDetail(
    organizationId: string,
    caseId: string,
  ): Promise<CaseDetailView | null>;
  findById(organizationId: string, caseId: string): Promise<Case | null>;
  saveMove(
    moved: Case,
    expected: { currentPhaseId: string; status: CaseStatus },
  ): Promise<CaseDetailView>;
  countByOrganization(organizationId: string): Promise<number>;
}
