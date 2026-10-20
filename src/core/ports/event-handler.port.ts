import { DomainEvent } from '@core/domain/events/domain-event.interface';

export interface EventHandlerPort<T extends DomainEvent = DomainEvent> {
    handle(event: T): Promise<void>;
}