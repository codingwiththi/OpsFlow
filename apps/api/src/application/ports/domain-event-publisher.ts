import type { CaseDomainEvent } from '../../domain/case/case-events';

export interface DomainEventPublisher {
  publish(events: CaseDomainEvent[]): Promise<void>;
}
