import { DomainEvent } from "@core/domain/events/domain-event.interface";

export interface EventDispatcherPort {
    dispatch(events: DomainEvent[]): Promise<void>
}