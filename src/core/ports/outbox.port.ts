import { DomainEvent } from "@core/domain/events/domain-event.interface";

export interface OutboxMessageInput {
    id?: string;
    aggregateType: string;
    aggregateId: string;
    eventType: string;
    payload: Record<string, unknown>;
    occurredAt: Date; 
}

export interface OutboxWriterPort {
    saveEvents(events: OutboxMessageInput[]): Promise<void>;
}

// Optional helper to convert DomainEvent to OutboxMessageInput
export function mapDomainEventToOutboxInput(
    event: DomainEvent,
    aggregateType = 'subscription'
) {
    const eventType = event.constructor.name;

    return {
        aggregateType,
        aggregateId: event.getAggregateId(),
        eventType,
        occurredAt: event.dateTimeOccurred,
        payload: {
            eventName: eventType,
            aggregateId: event.getAggregateId(),
            occurredAt: event.dateTimeOccurred,
            data: {... event }
        },
    }
}