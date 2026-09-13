import { DomainEvent } from '../domain/events/domain-event.interface.js';

export interface EventHandlerPort<T extends DomainEvent = DomainEvent> {
    handle(event: T): Promise<void>;
}