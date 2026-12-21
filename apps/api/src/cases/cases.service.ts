import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { CaseStatus, ProcessStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { hasTransitionCondition } from '../processes/transition-condition';
import { CaseEventType } from './case-events';
import { assertCaseCanMove } from './case-state-machine';
import { CreateCaseDto } from './dto/create-case.dto';
import { ListCasesDto } from './dto/list-cases.dto';
import { MoveCaseDto } from './dto/move-case.dto';

const caseDetailInclude = {
  currentPhase: true,
  events: { orderBy: { createdAt: 'asc' as const } },
} satisfies Prisma.CaseInclude;

@Injectable()
export class CasesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    organizationId: string,
    actorId: string,
    dto: CreateCaseDto,
  ) {
    const process = await this.prisma.process.findFirst({
      where: { id: dto.processId, organizationId },
      include: { phases: { orderBy: { order: 'asc' } } },
    });

    if (!process) {
      throw new NotFoundException('Processo não encontrado');
    }

    if (process.status !== ProcessStatus.ACTIVE) {
      throw new ConflictException(
        'Casos só podem ser abertos em processos ACTIVE',
      );
    }

    const startPhase = process.phases[0];
    if (!startPhase) {
      throw new ConflictException('Processo ACTIVE sem fase inicial');
    }

    if (dto.assigneeId) {
      await this.requireAssignee(organizationId, dto.assigneeId);
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = await this.nextCode(organizationId);

      try {
        return await this.prisma.$transaction(async (tx) => {
          const created = await tx.case.create({
            data: {
              organizationId,
              processId: process.id,
              currentPhaseId: startPhase.id,
              assigneeId: dto.assigneeId,
              code,
              title: dto.title,
              clientName: dto.clientName,
              priority: dto.priority,
              tier: dto.tier,
              status: CaseStatus.OPEN,
              metadata: (dto.metadata ?? {}) as Prisma.InputJsonValue,
            },
          });

          await tx.caseEvent.create({
            data: {
              organizationId,
              caseId: created.id,
              actorId,
              type: CaseEventType.CREATED,
              payload: {
                processId: process.id,
                phaseId: startPhase.id,
                code,
              },
            },
          });

          return tx.case.findFirstOrThrow({
            where: { id: created.id, organizationId },
            include: caseDetailInclude,
          });
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002' &&
          attempt < 4
        ) {
          continue;
        }
        throw error;
      }
    }

    throw new ConflictException('Não foi possível gerar o código do caso');
  }

  list(organizationId: string, query: ListCasesDto) {
    return this.prisma.case.findMany({
      where: {
        organizationId,
        processId: query.processId,
        status: query.status,
      },
      include: { currentPhase: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(organizationId: string, caseId: string) {
    const found = await this.prisma.case.findFirst({
      where: { id: caseId, organizationId },
      include: caseDetailInclude,
    });

    if (!found) {
      throw new NotFoundException('Caso não encontrado');
    }

    return found;
  }

  async move(
    organizationId: string,
    actorId: string,
    caseId: string,
    dto: MoveCaseDto,
  ) {
    const current = await this.get(organizationId, caseId);
    const process = await this.prisma.process.findFirst({
      where: { id: current.processId, organizationId },
    });

    if (!process) {
      throw new NotFoundException('Processo não encontrado');
    }

    const target = await this.prisma.phase.findFirst({
      where: { id: dto.toPhaseId, processId: process.id },
    });

    if (!target) {
      throw new NotFoundException('Fase de destino não encontrada');
    }

    const transition = await this.prisma.phaseTransition.findFirst({
      where: {
        processId: process.id,
        fromPhaseId: current.currentPhaseId,
        toPhaseId: target.id,
      },
    });

    assertCaseCanMove({
      caseStatus: current.status,
      processStatus: process.status,
      transitionExists: Boolean(transition),
      transitionHasCondition: hasTransitionCondition(transition?.condition),
    });

    const nextStatus = target.isTerminal
      ? CaseStatus.COMPLETED
      : CaseStatus.IN_PROGRESS;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.case.updateMany({
        where: {
          id: current.id,
          organizationId,
          currentPhaseId: current.currentPhaseId,
          status: current.status,
        },
        data: {
          currentPhaseId: target.id,
          status: nextStatus,
          enteredPhaseAt: new Date(),
        },
      });

      if (updated.count !== 1) {
        throw new ConflictException(
          'O caso foi alterado por outro movimento; recarregue e tente de novo',
        );
      }

      await tx.caseEvent.create({
        data: {
          organizationId,
          caseId: current.id,
          actorId,
          type: CaseEventType.MOVED,
          payload: {
            fromPhaseId: current.currentPhaseId,
            toPhaseId: target.id,
            transitionId: transition?.id,
            note: dto.note ?? null,
          },
        },
      });

      if (target.isTerminal) {
        await tx.caseEvent.create({
          data: {
            organizationId,
            caseId: current.id,
            actorId,
            type: CaseEventType.COMPLETED,
            payload: {
              phaseId: target.id,
            },
          },
        });
      }

      return tx.case.findFirstOrThrow({
        where: { id: current.id, organizationId },
        include: caseDetailInclude,
      });
    });
  }

  private async requireAssignee(organizationId: string, assigneeId: string) {
    const assignee = await this.prisma.user.findFirst({
      where: { id: assigneeId, organizationId },
      select: { id: true },
    });

    if (!assignee) {
      throw new NotFoundException('Responsável não encontrado');
    }
  }

  private async nextCode(organizationId: string): Promise<string> {
    const count = await this.prisma.case.count({ where: { organizationId } });
    return `C-${String(count + 1).padStart(4, '0')}`;
  }
}
