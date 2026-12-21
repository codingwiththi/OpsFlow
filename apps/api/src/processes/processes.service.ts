import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { ProcessStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePhaseDto } from './dto/create-phase.dto';
import { CreateProcessDto } from './dto/create-process.dto';
import { CreateTransitionDto } from './dto/create-transition.dto';
import { UpdatePhaseDto } from './dto/update-phase.dto';
import { UpdateProcessDto } from './dto/update-process.dto';
import { assertProcessCanPublish } from './process-graph';
import { assertTransitionConditionUnsupported } from './transition-condition';

const processDetailInclude = {
  phases: { orderBy: { order: 'asc' as const } },
  transitions: { orderBy: { createdAt: 'asc' as const } },
} satisfies Prisma.ProcessInclude;

type ProcessLockRow = {
  id: string;
  status: ProcessStatus;
};

@Injectable()
export class ProcessesService {
  constructor(private readonly prisma: PrismaService) {}

  create(organizationId: string, dto: CreateProcessDto) {
    return this.prisma.process.create({
      data: {
        organizationId,
        name: dto.name,
        description: dto.description,
        status: ProcessStatus.DRAFT,
      },
    });
  }

  list(organizationId: string) {
    return this.prisma.process.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(organizationId: string, processId: string) {
    const process = await this.prisma.process.findFirst({
      where: { id: processId, organizationId },
      include: processDetailInclude,
    });

    if (!process) {
      throw new NotFoundException('Processo não encontrado');
    }

    return process;
  }

  async update(
    organizationId: string,
    processId: string,
    dto: UpdateProcessDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const process = await this.lockDraft(tx, organizationId, processId);

      return tx.process.update({
        where: { id: process.id },
        data: {
          name: dto.name,
          description: dto.description,
        },
      });
    });
  }

  async remove(organizationId: string, processId: string) {
    return this.prisma.$transaction(async (tx) => {
      const process = await this.lockDraft(tx, organizationId, processId);
      const caseCount = await tx.case.count({
        where: { processId: process.id, organizationId },
      });

      if (caseCount > 0) {
        throw new ConflictException(
          'Não é possível excluir um processo que já possui casos',
        );
      }

      await tx.process.delete({ where: { id: process.id } });
      return { id: process.id };
    });
  }

  async publish(organizationId: string, processId: string) {
    return this.prisma.$transaction(async (tx) => {
      const locked = await this.lockProcess(tx, organizationId, processId);

      if (locked.status !== ProcessStatus.DRAFT) {
        throw new ConflictException(
          'Somente processos em DRAFT podem ser publicados',
        );
      }

      const process = await tx.process.findFirstOrThrow({
        where: { id: locked.id, organizationId },
        include: processDetailInclude,
      });

      assertProcessCanPublish(process.phases, process.transitions);

      return tx.process.update({
        where: { id: process.id },
        data: { status: ProcessStatus.ACTIVE },
        include: processDetailInclude,
      });
    });
  }

  async archive(organizationId: string, processId: string) {
    return this.prisma.$transaction(async (tx) => {
      const locked = await this.lockProcess(tx, organizationId, processId);

      if (locked.status !== ProcessStatus.ACTIVE) {
        throw new ConflictException(
          'Somente processos ACTIVE podem ser arquivados',
        );
      }

      return tx.process.update({
        where: { id: locked.id },
        data: { status: ProcessStatus.ARCHIVED },
        include: processDetailInclude,
      });
    });
  }

  async createPhase(
    organizationId: string,
    processId: string,
    dto: CreatePhaseDto,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const process = await this.lockDraft(tx, organizationId, processId);

        return tx.phase.create({
          data: {
            processId: process.id,
            name: dto.name,
            order: dto.order,
            slaHours: dto.slaHours,
            capacity: dto.capacity,
            estimatedHours: dto.estimatedHours,
            isTerminal: dto.isTerminal ?? false,
          },
        });
      });
    } catch (error) {
      this.rethrowUnique(error, 'Já existe uma fase com esta ordem');
    }
  }

  async updatePhase(
    organizationId: string,
    processId: string,
    phaseId: string,
    dto: UpdatePhaseDto,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.lockDraft(tx, organizationId, processId);
        await this.requirePhase(tx, processId, phaseId);

        return tx.phase.update({
          where: { id: phaseId },
          data: {
            name: dto.name,
            order: dto.order,
            slaHours: dto.slaHours,
            capacity: dto.capacity,
            estimatedHours: dto.estimatedHours,
            isTerminal: dto.isTerminal,
          },
        });
      });
    } catch (error) {
      this.rethrowUnique(error, 'Já existe uma fase com esta ordem');
    }
  }

  async removePhase(
    organizationId: string,
    processId: string,
    phaseId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockDraft(tx, organizationId, processId);
      await this.requirePhase(tx, processId, phaseId);
      await tx.phase.delete({ where: { id: phaseId } });
      return { id: phaseId };
    });
  }

  async createTransition(
    organizationId: string,
    processId: string,
    dto: CreateTransitionDto,
  ) {
    assertTransitionConditionUnsupported(dto.condition);

    if (dto.fromPhaseId === dto.toPhaseId) {
      throw new BadRequestException('Transição não pode ligar a fase a si mesma');
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const process = await this.lockDraft(tx, organizationId, processId);
        await this.requirePhase(tx, process.id, dto.fromPhaseId);
        await this.requirePhase(tx, process.id, dto.toPhaseId);

        return tx.phaseTransition.create({
          data: {
            processId: process.id,
            fromPhaseId: dto.fromPhaseId,
            toPhaseId: dto.toPhaseId,
            label: dto.label,
          },
        });
      });
    } catch (error) {
      this.rethrowUnique(error, 'Esta transição já existe');
    }
  }

  async removeTransition(
    organizationId: string,
    processId: string,
    transitionId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockDraft(tx, organizationId, processId);

      const transition = await tx.phaseTransition.findFirst({
        where: { id: transitionId, processId },
      });

      if (!transition) {
        throw new NotFoundException('Transição não encontrada');
      }

      await tx.phaseTransition.delete({ where: { id: transition.id } });
      return { id: transition.id };
    });
  }

  private async lockProcess(
    tx: Prisma.TransactionClient,
    organizationId: string,
    processId: string,
  ): Promise<ProcessLockRow> {
    const rows = await tx.$queryRaw<ProcessLockRow[]>`
      SELECT id, status
      FROM "Process"
      WHERE id = ${processId} AND "organizationId" = ${organizationId}
      FOR UPDATE
    `;

    const process = rows[0];
    if (!process) {
      throw new NotFoundException('Processo não encontrado');
    }

    return process;
  }

  private async lockDraft(
    tx: Prisma.TransactionClient,
    organizationId: string,
    processId: string,
  ): Promise<ProcessLockRow> {
    const process = await this.lockProcess(tx, organizationId, processId);

    if (process.status !== ProcessStatus.DRAFT) {
      throw new ConflictException(
        'O grafo só pode ser alterado enquanto o processo está em DRAFT',
      );
    }

    return process;
  }

  private async requirePhase(
    tx: Prisma.TransactionClient,
    processId: string,
    phaseId: string,
  ) {
    const phase = await tx.phase.findFirst({
      where: { id: phaseId, processId },
    });

    if (!phase) {
      throw new NotFoundException('Fase não encontrada');
    }

    return phase;
  }

  private rethrowUnique(error: unknown, message: string): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(message);
    }

    throw error;
  }
}
