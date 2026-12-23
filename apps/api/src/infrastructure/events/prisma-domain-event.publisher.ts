import { Injectable } from '@nestjs/common';
import type { DomainEventPublisher } from '../../application/ports/domain-event-publisher';
import {
  CaseEventType,
  type CaseDomainEvent,
} from '../../domain/case/case-events';
import { prismaClient } from '../prisma/prisma-client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaDomainEventPublisher implements DomainEventPublisher {
  constructor(private readonly prisma: PrismaService) {}

  async publish(events: CaseDomainEvent[]): Promise<void> {
    const db = prismaClient(this.prisma);

    for (const event of events) {
      if (event.type === 'CaseCreated') {
        await db.caseEvent.create({
          data: {
            organizationId: event.organizationId,
            caseId: event.caseId,
            actorId: event.actorId,
            type: CaseEventType.CREATED,
            payload: {
              processId: event.processId,
              phaseId: event.phaseId,
              code: event.code,
            },
          },
        });
      }

      if (event.type === 'CaseMoved') {
        await db.caseEvent.create({
          data: {
            organizationId: event.organizationId,
            caseId: event.caseId,
            actorId: event.actorId,
            type: CaseEventType.MOVED,
            payload: {
              fromPhaseId: event.fromPhaseId,
              toPhaseId: event.toPhaseId,
              transitionId: event.transitionId,
              note: event.note,
            },
          },
        });
      }

      if (event.type === 'CaseCompleted') {
        await db.caseEvent.create({
          data: {
            organizationId: event.organizationId,
            caseId: event.caseId,
            actorId: event.actorId,
            type: CaseEventType.COMPLETED,
            payload: {
              phaseId: event.phaseId,
            },
          },
        });
      }
    }
  }
}
