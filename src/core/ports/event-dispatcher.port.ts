import { DomainEvent } from "@core/domain/events/domain-event.interface.js";

export interface EventDispatcherPort {
    dispatch(events: DomainEvent[]): Promise<void>
}