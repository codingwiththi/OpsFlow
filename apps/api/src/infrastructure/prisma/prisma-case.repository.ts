import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import type {
  CaseDetailView,
  CaseRepository,
  CaseView,
} from '../../application/ports/case.repository';
import { Case } from '../../domain/case/case';
import type { CaseStatus } from '../../domain/case/case';
import { ConcurrencyConflictError } from '../../domain/shared/domain-error';
import { prismaClient } from './prisma-client';
import { rethrowUnique } from './prisma-errors';
import { PrismaService } from './prisma.service';

const caseDetailInclude = {
  currentPhase: true,
  events: { orderBy: { createdAt: 'asc' as const } },
} satisfies Prisma.CaseInclude;

@Injectable()
export class PrismaCaseRepository implements CaseRepository {
  constructor(private readonly prisma: PrismaService) {}

  async insert(opened: Case): Promise<CaseDetailView> {
    const snapshot = opened.snapshot();

    try {
      const created = await prismaClient(this.prisma).case.create({
        data: {
          organizationId: snapshot.organizationId,
          processId: snapshot.processId,
          currentPhaseId: snapshot.currentPhaseId,
          assigneeId: snapshot.assigneeId,
          code: snapshot.code,
          title: snapshot.title,
          clientName: snapshot.clientName,
          priority: snapshot.priority,
          tier: snapshot.tier,
          status: snapshot.status,
          metadata: snapshot.metadata as Prisma.InputJsonValue,
        },
      });

      opened.assignId(created.id);

      return prismaClient(this.prisma).case.findFirstOrThrow({
        where: { id: created.id, organizationId: snapshot.organizationId },
        include: caseDetailInclude,
      }) as Promise<CaseDetailView>;
    } catch (error) {
      rethrowUnique(error, 'case-code');
    }
  }

  list(
    organizationId: string,
    query: { processId?: string; status?: CaseStatus },
  ): Promise<Array<CaseView & { currentPhase: unknown }>> {
    return prismaClient(this.prisma).case.findMany({
      where: {
        organizationId,
        processId: query.processId,
        status: query.status,
      },
      include: { currentPhase: true },
      orderBy: { createdAt: 'desc' },
    }) as Promise<Array<CaseView & { currentPhase: unknown }>>;
  }

  findDetail(
    organizationId: string,
    caseId: string,
  ): Promise<CaseDetailView | null> {
    return prismaClient(this.prisma).case.findFirst({
      where: { id: caseId, organizationId },
      include: caseDetailInclude,
    }) as Promise<CaseDetailView | null>;
  }

  async findById(organizationId: string, caseId: string): Promise<Case | null> {
    const found = await prismaClient(this.prisma).case.findFirst({
      where: { id: caseId, organizationId },
    });

    if (!found) {
      return null;
    }

    return Case.rehydrate({
      id: found.id,
      organizationId: found.organizationId,
      processId: found.processId,
      currentPhaseId: found.currentPhaseId,
      assigneeId: found.assigneeId,
      code: found.code,
      title: found.title,
      clientName: found.clientName,
      priority: found.priority,
      tier: found.tier,
      status: found.status,
      metadata: (found.metadata ?? {}) as Record<string, unknown>,
    });
  }

  async saveMove(
    moved: Case,
    expected: { currentPhaseId: string; status: CaseStatus },
  ): Promise<CaseDetailView> {
    const snapshot = moved.snapshot();
    const updated = await prismaClient(this.prisma).case.updateMany({
      where: {
        id: snapshot.id,
        organizationId: snapshot.organizationId,
        currentPhaseId: expected.currentPhaseId,
        status: expected.status,
      },
      data: {
        currentPhaseId: snapshot.currentPhaseId,
        status: snapshot.status,
        enteredPhaseAt: new Date(),
      },
    });

    if (updated.count !== 1) {
      throw new ConcurrencyConflictError();
    }

    return prismaClient(this.prisma).case.findFirstOrThrow({
      where: { id: snapshot.id, organizationId: snapshot.organizationId },
      include: caseDetailInclude,
    }) as Promise<CaseDetailView>;
  }

  countByOrganization(organizationId: string): Promise<number> {
    return prismaClient(this.prisma).case.count({ where: { organizationId } });
  }
}
