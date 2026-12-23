import { Injectable } from '@nestjs/common';
import type {
  PhaseView,
  ProcessDetailView,
  ProcessRepository,
  ProcessView,
  TransitionView,
} from '../../application/ports/process.repository';
import { Process } from '../../domain/process/process';
import { NotFoundError } from '../../domain/shared/domain-error';
import { prismaClient } from './prisma-client';
import { rethrowUnique } from './prisma-errors';
import { PrismaService } from './prisma.service';

const processDetailInclude = {
  phases: { orderBy: { order: 'asc' as const } },
  transitions: { orderBy: { createdAt: 'asc' as const } },
};

@Injectable()
export class PrismaProcessRepository implements ProcessRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(input: {
    organizationId: string;
    name: string;
    description?: string;
  }): Promise<ProcessView> {
    return prismaClient(this.prisma).process.create({
      data: {
        organizationId: input.organizationId,
        name: input.name,
        description: input.description,
        status: 'DRAFT',
      },
    });
  }

  list(organizationId: string): Promise<ProcessView[]> {
    return prismaClient(this.prisma).process.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  findDetail(
    organizationId: string,
    processId: string,
  ): Promise<ProcessDetailView | null> {
    return prismaClient(this.prisma).process.findFirst({
      where: { id: processId, organizationId },
      include: processDetailInclude,
    });
  }

  async findAggregate(
    organizationId: string,
    processId: string,
  ): Promise<Process | null> {
    const detail = await this.findDetail(organizationId, processId);
    return detail ? this.toAggregate(detail) : null;
  }

  async lockById(organizationId: string, processId: string): Promise<Process> {
    const db = prismaClient(this.prisma);
    const rows = await db.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM "Process"
      WHERE id = ${processId} AND "organizationId" = ${organizationId}
      FOR UPDATE
    `;

    if (!rows[0]) {
      throw new NotFoundError('Processo não encontrado');
    }

    const detail = await db.process.findFirst({
      where: { id: processId, organizationId },
      include: processDetailInclude,
    });

    if (!detail) {
      throw new NotFoundError('Processo não encontrado');
    }

    return this.toAggregate(detail);
  }

  private toAggregate(detail: ProcessDetailView): Process {
    return Process.rehydrate({
      id: detail.id,
      organizationId: detail.organizationId,
      name: detail.name,
      description: detail.description,
      status: detail.status as Process['status'],
      phases: detail.phases.map((phase) => ({
        id: phase.id,
        name: phase.name,
        order: phase.order,
        slaHours: phase.slaHours,
        capacity: phase.capacity,
        estimatedHours: phase.estimatedHours,
        isTerminal: phase.isTerminal,
      })),
      transitions: detail.transitions.map((transition) => ({
        id: transition.id,
        fromPhaseId: transition.fromPhaseId,
        toPhaseId: transition.toPhaseId,
        label: transition.label,
        condition: transition.condition,
      })),
    });
  }

  async saveStatusAndMeta(
    process: Process,
  ): Promise<ProcessDetailView> {
    const snapshot = process.snapshot();
    return prismaClient(this.prisma).process.update({
      where: { id: snapshot.id },
      data: {
        name: snapshot.name,
        description: snapshot.description,
        status: snapshot.status,
      },
      include: processDetailInclude,
    });
  }

  countCases(organizationId: string, processId: string): Promise<number> {
    return prismaClient(this.prisma).case.count({
      where: { processId, organizationId },
    });
  }

  async delete(processId: string): Promise<void> {
    await prismaClient(this.prisma).process.delete({ where: { id: processId } });
  }

  async createPhase(
    processId: string,
    input: {
      name: string;
      order: number;
      slaHours?: number;
      capacity?: number;
      estimatedHours?: number;
      isTerminal?: boolean;
    },
  ): Promise<PhaseView> {
    try {
      return await prismaClient(this.prisma).phase.create({
        data: {
          processId,
          name: input.name,
          order: input.order,
          slaHours: input.slaHours,
          capacity: input.capacity,
          estimatedHours: input.estimatedHours,
          isTerminal: input.isTerminal ?? false,
        },
      });
    } catch (error) {
      rethrowUnique(error, 'phase-order');
    }
  }

  async updatePhase(
    phaseId: string,
    input: {
      name?: string;
      order?: number;
      slaHours?: number;
      capacity?: number;
      estimatedHours?: number;
      isTerminal?: boolean;
    },
  ): Promise<PhaseView> {
    try {
      return await prismaClient(this.prisma).phase.update({
        where: { id: phaseId },
        data: input,
      });
    } catch (error) {
      rethrowUnique(error, 'phase-order');
    }
  }

  async deletePhase(phaseId: string): Promise<void> {
    await prismaClient(this.prisma).phase.delete({ where: { id: phaseId } });
  }

  async createTransition(
    processId: string,
    input: {
      fromPhaseId: string;
      toPhaseId: string;
      label?: string;
    },
  ): Promise<TransitionView> {
    try {
      return await prismaClient(this.prisma).phaseTransition.create({
        data: {
          processId,
          fromPhaseId: input.fromPhaseId,
          toPhaseId: input.toPhaseId,
          label: input.label,
        },
      });
    } catch (error) {
      rethrowUnique(error, 'transition');
    }
  }

  findTransition(
    processId: string,
    transitionId: string,
  ): Promise<TransitionView | null> {
    return prismaClient(this.prisma).phaseTransition.findFirst({
      where: { id: transitionId, processId },
    });
  }

  async deleteTransition(transitionId: string): Promise<void> {
    await prismaClient(this.prisma).phaseTransition.delete({
      where: { id: transitionId },
    });
  }

  findPhase(processId: string, phaseId: string): Promise<PhaseView | null> {
    return prismaClient(this.prisma).phase.findFirst({
      where: { id: phaseId, processId },
    });
  }
}
