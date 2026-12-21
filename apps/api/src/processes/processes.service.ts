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

const processDetailInclude = {
  phases: { orderBy: { order: 'asc' as const } },
  transitions: { orderBy: { createdAt: 'asc' as const } },
} satisfies Prisma.ProcessInclude;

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
    const process = await this.requireDraft(organizationId, processId);

    return this.prisma.process.update({
      where: { id: process.id },
      data: {
        name: dto.name,
        description: dto.description,
      },
    });
  }

  async remove(organizationId: string, processId: string) {
    const process = await this.requireDraft(organizationId, processId);
    const caseCount = await this.prisma.case.count({
      where: { processId: process.id, organizationId },
    });

    if (caseCount > 0) {
      throw new ConflictException(
        'Não é possível excluir um processo que já possui casos',
      );
    }

    await this.prisma.process.delete({ where: { id: process.id } });
    return { id: process.id };
  }

  async publish(organizationId: string, processId: string) {
    const process = await this.get(organizationId, processId);

    if (process.status !== ProcessStatus.DRAFT) {
      throw new ConflictException('Somente processos em DRAFT podem ser publicados');
    }

    assertProcessCanPublish(process.phases, process.transitions);

    return this.prisma.process.update({
      where: { id: process.id },
      data: { status: ProcessStatus.ACTIVE },
      include: processDetailInclude,
    });
  }

  async archive(organizationId: string, processId: string) {
    const process = await this.get(organizationId, processId);

    if (process.status !== ProcessStatus.ACTIVE) {
      throw new ConflictException(
        'Somente processos ACTIVE podem ser arquivados',
      );
    }

    return this.prisma.process.update({
      where: { id: process.id },
      data: { status: ProcessStatus.ARCHIVED },
      include: processDetailInclude,
    });
  }

  async createPhase(
    organizationId: string,
    processId: string,
    dto: CreatePhaseDto,
  ) {
    const process = await this.requireDraft(organizationId, processId);

    try {
      return await this.prisma.phase.create({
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
    await this.requireDraft(organizationId, processId);
    await this.requirePhase(processId, phaseId);

    try {
      return await this.prisma.phase.update({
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
    } catch (error) {
      this.rethrowUnique(error, 'Já existe uma fase com esta ordem');
    }
  }

  async removePhase(
    organizationId: string,
    processId: string,
    phaseId: string,
  ) {
    await this.requireDraft(organizationId, processId);
    await this.requirePhase(processId, phaseId);
    await this.prisma.phase.delete({ where: { id: phaseId } });
    return { id: phaseId };
  }

  async createTransition(
    organizationId: string,
    processId: string,
    dto: CreateTransitionDto,
  ) {
    const process = await this.requireDraft(organizationId, processId);

    if (dto.fromPhaseId === dto.toPhaseId) {
      throw new BadRequestException('Transição não pode ligar a fase a si mesma');
    }

    await this.requirePhase(process.id, dto.fromPhaseId);
    await this.requirePhase(process.id, dto.toPhaseId);

    try {
      return await this.prisma.phaseTransition.create({
        data: {
          processId: process.id,
          fromPhaseId: dto.fromPhaseId,
          toPhaseId: dto.toPhaseId,
          label: dto.label,
          condition: dto.condition,
        },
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
    await this.requireDraft(organizationId, processId);

    const transition = await this.prisma.phaseTransition.findFirst({
      where: { id: transitionId, processId },
    });

    if (!transition) {
      throw new NotFoundException('Transição não encontrada');
    }

    await this.prisma.phaseTransition.delete({ where: { id: transition.id } });
    return { id: transition.id };
  }

  private async requireDraft(organizationId: string, processId: string) {
    const process = await this.prisma.process.findFirst({
      where: { id: processId, organizationId },
    });

    if (!process) {
      throw new NotFoundException('Processo não encontrado');
    }

    if (process.status !== ProcessStatus.DRAFT) {
      throw new ConflictException(
        'O grafo só pode ser alterado enquanto o processo está em DRAFT',
      );
    }

    return process;
  }

  private async requirePhase(processId: string, phaseId: string) {
    const phase = await this.prisma.phase.findFirst({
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
