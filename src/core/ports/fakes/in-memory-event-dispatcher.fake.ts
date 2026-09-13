import { DomainEvent } from "@core/domain/events/domain-event.interface.js";
import { EventDispatcherPort } from '@core/ports/event-dispatcher.port.js';
import { EventHandlerPort } from "@core/ports/event-handler.port.js";
export class InMemoryEventDispatcherFake implements EventDispatcherPort {
    private handlers: Map<string, EventHandlerPort[]> = new Map();
    public dispatcherEvents: DomainEvent[] = [];

    register(eventName: string, handler: EventHandlerPort): void {
        const currentHandlers = this.handlers.get(eventName) ?? [];
        this.handlers.set(eventName, [...currentHandlers, handler];)
    }
    
    async dispatch(events: DomainEvent[]): Promise<void> {
        for(const event of events) {
            this.dispatcherEvents.push(event);
            const eventName = event.constructor.name;
            const registeredHandlers = this.handlers.get(eventName) ?? [];

            for(const handler of registeredHandlers) {
                await handler.handle(event);
            }
        }
    }
}
