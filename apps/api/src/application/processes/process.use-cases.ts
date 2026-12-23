import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../domain/shared/domain-error';
import type { ProcessRepository } from '../ports/process.repository';
import { PROCESS_REPOSITORY, UNIT_OF_WORK } from '../ports/tokens';
import type { UnitOfWork } from '../ports/unit-of-work';

@Injectable()
export class CreateProcessUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
  ) {}

  execute(
    organizationId: string,
    input: { name: string; description?: string },
  ) {
    return this.processes.create({
      organizationId,
      name: input.name,
      description: input.description,
    });
  }
}

@Injectable()
export class ListProcessesUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
  ) {}

  execute(organizationId: string) {
    return this.processes.list(organizationId);
  }
}

@Injectable()
export class GetProcessUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
  ) {}

  async execute(organizationId: string, processId: string) {
    const process = await this.processes.findDetail(organizationId, processId);
    if (!process) {
      throw new NotFoundError('Processo não encontrado');
    }
    return process;
  }
}

@Injectable()
export class UpdateProcessUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(
    organizationId: string,
    processId: string,
    input: { name?: string; description?: string },
  ) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      process.rename(input.name, input.description);
      const saved = await this.processes.saveStatusAndMeta(process);
      return {
        id: saved.id,
        organizationId: saved.organizationId,
        name: saved.name,
        description: saved.description,
        status: saved.status,
        createdAt: saved.createdAt,
        updatedAt: saved.updatedAt,
      };
    });
  }
}

@Injectable()
export class DeleteProcessUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(organizationId: string, processId: string) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      const caseCount = await this.processes.countCases(
        organizationId,
        process.id,
      );
      process.assertCanDelete(caseCount);
      await this.processes.delete(process.id);
      return { id: process.id };
    });
  }
}

@Injectable()
export class PublishProcessUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(organizationId: string, processId: string) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      process.publish();
      return this.processes.saveStatusAndMeta(process);
    });
  }
}

@Injectable()
export class ArchiveProcessUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(organizationId: string, processId: string) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      process.archive();
      return this.processes.saveStatusAndMeta(process);
    });
  }
}

@Injectable()
export class CreatePhaseUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(
    organizationId: string,
    processId: string,
    input: {
      name: string;
      order: number;
      slaHours?: number;
      capacity?: number;
      estimatedHours?: number;
      isTerminal?: boolean;
    },
  ) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      process.addPhase(input);
      return this.processes.createPhase(process.id, input);
    });
  }
}

@Injectable()
export class UpdatePhaseUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(
    organizationId: string,
    processId: string,
    phaseId: string,
    input: {
      name?: string;
      order?: number;
      slaHours?: number;
      capacity?: number;
      estimatedHours?: number;
      isTerminal?: boolean;
    },
  ) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      process.updatePhase(phaseId, input);
      return this.processes.updatePhase(phaseId, input);
    });
  }
}

@Injectable()
export class DeletePhaseUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(organizationId: string, processId: string, phaseId: string) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      process.removePhase(phaseId);
      await this.processes.deletePhase(phaseId);
      return { id: phaseId };
    });
  }
}

@Injectable()
export class CreateTransitionUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(
    organizationId: string,
    processId: string,
    input: {
      fromPhaseId: string;
      toPhaseId: string;
      label?: string;
      condition?: string;
    },
  ) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      process.addTransition(input);
      return this.processes.createTransition(process.id, {
        fromPhaseId: input.fromPhaseId,
        toPhaseId: input.toPhaseId,
        label: input.label,
      });
    });
  }
}

@Injectable()
export class DeleteTransitionUseCase {
  constructor(
    @Inject(PROCESS_REPOSITORY) private readonly processes: ProcessRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  execute(organizationId: string, processId: string, transitionId: string) {
    return this.unitOfWork.run(async () => {
      const process = await this.processes.lockById(organizationId, processId);
      process.removeTransition(transitionId);
      await this.processes.deleteTransition(transitionId);
      return { id: transitionId };
    });
  }
}
