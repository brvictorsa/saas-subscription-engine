import { DomainEvent } from "@core/domain/events/domain-event.interface.js";
import { EventDispatcherPort } from '@core/ports/event-dispatcher.port.js';

export class InMemoryEventDispatcherFake implements EventDispatcherPort {
    public dispatcherEvents: DomainEvent[] = [];
    
    async dispatch(events: DomainEvent[]): Promise<void> {
        this.dispatcherEvents.push(...events);
    }
}
