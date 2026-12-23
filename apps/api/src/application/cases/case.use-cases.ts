import { Inject, Injectable } from '@nestjs/common';
import { Case } from '../../domain/case/case';
import type { CasePriority, CaseStatus } from '../../domain/case/case';
import {
  ConflictError,
  DuplicateCaseCodeError,
  NotFoundError,
} from '../../domain/shared/domain-error';
import type { AuthRepository } from '../ports/auth.repository';
import type { CaseRepository } from '../ports/case.repository';
import type { DomainEventPublisher } from '../ports/domain-event-publisher';
import type { ProcessRepository } from '../ports/process.repository';
import {
  AUTH_REPOSITORY,
  CASE_REPOSITORY,
  DOMAIN_EVENT_PUBLISHER,
  PROCESS_REPOSITORY,
  UNIT_OF_WORK,
} from '../ports/tokens';
import type { UnitOfWork } from '../ports/unit-of-work';

@Injectable()
export class CreateCaseUseCase {
  constructor(
    @Inject(CASE_REPOSITORY) private readonly cases: CaseRepository,
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(AUTH_REPOSITORY) private readonly auth: AuthRepository,
    @Inject(DOMAIN_EVENT_PUBLISHER)
    private readonly events: DomainEventPublisher,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(
    organizationId: string,
    actorId: string,
    input: {
      processId: string;
      title: string;
      clientName?: string;
      priority?: CasePriority;
      tier?: string;
      assigneeId?: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    const process = await this.processes.findAggregate(
      organizationId,
      input.processId,
    );
    if (!process) {
      throw new NotFoundError('Processo não encontrado');
    }
    process.assertCanOpenCase();

    if (input.assigneeId) {
      const exists = await this.auth.userExistsInOrganization(
        input.assigneeId,
        organizationId,
      );
      if (!exists) {
        throw new NotFoundError('Responsável não encontrado');
      }
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const count = await this.cases.countByOrganization(organizationId);
      const code = `C-${String(count + 1).padStart(4, '0')}`;

      try {
        return await this.unitOfWork.run(async () => {
          const start = process.assertCanOpenCase();
          const opened = Case.open({
            organizationId,
            processId: process.id,
            startPhaseId: start.id,
            actorId,
            code,
            title: input.title,
            clientName: input.clientName,
            priority: input.priority,
            tier: input.tier,
            assigneeId: input.assigneeId,
            metadata: input.metadata,
          });

          await this.cases.insert(opened);
          await this.events.publish(opened.pullEvents());
          const detail = await this.cases.findDetail(organizationId, opened.id);
          if (!detail) {
            throw new NotFoundError('Caso não encontrado');
          }
          return detail;
        });
      } catch (error) {
        if (error instanceof DuplicateCaseCodeError && attempt < 4) {
          continue;
        }
        throw error;
      }
    }

    throw new ConflictError('Não foi possível gerar o código do caso');
  }
}

@Injectable()
export class ListCasesUseCase {
  constructor(
    @Inject(CASE_REPOSITORY) private readonly cases: CaseRepository,
  ) {}

  execute(
    organizationId: string,
    query: { processId?: string; status?: CaseStatus },
  ) {
    return this.cases.list(organizationId, query);
  }
}

@Injectable()
export class GetCaseUseCase {
  constructor(
    @Inject(CASE_REPOSITORY) private readonly cases: CaseRepository,
  ) {}

  async execute(organizationId: string, caseId: string) {
    const found = await this.cases.findDetail(organizationId, caseId);
    if (!found) {
      throw new NotFoundError('Caso não encontrado');
    }
    return found;
  }
}

@Injectable()
export class MoveCaseUseCase {
  constructor(
    @Inject(CASE_REPOSITORY) private readonly cases: CaseRepository,
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(DOMAIN_EVENT_PUBLISHER)
    private readonly events: DomainEventPublisher,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(
    organizationId: string,
    actorId: string,
    caseId: string,
    input: { toPhaseId: string; note?: string },
  ) {
    return this.unitOfWork.run(async () => {
      const current = await this.cases.findById(organizationId, caseId);
      if (!current) {
        throw new NotFoundError('Caso não encontrado');
      }

      const expected = {
        currentPhaseId: current.currentPhaseId,
        status: current.status,
      };

      const process = await this.processes.findAggregate(
        organizationId,
        current.processId,
      );
      if (!process) {
        throw new NotFoundError('Processo não encontrado');
      }
      const target = process.phases.find((phase) => phase.id === input.toPhaseId);
      if (!target) {
        throw new NotFoundError('Fase de destino não encontrada');
      }

      const transition = process.findTransition(
        current.currentPhaseId,
        target.id,
      );

      current.move({
        actorId,
        processStatus: process.status,
        targetPhaseId: target.id,
        targetIsTerminal: target.isTerminal,
        transition: transition
          ? { id: transition.id, condition: transition.condition }
          : null,
        note: input.note,
      });

      await this.cases.saveMove(current, expected);
      await this.events.publish(current.pullEvents());

      const detail = await this.cases.findDetail(organizationId, current.id);
      if (!detail) {
        throw new NotFoundError('Caso não encontrado');
      }
      return detail;
    });
  }
}
