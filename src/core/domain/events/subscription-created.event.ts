import { DomainEvent } from '@core/domain/events/domain-event.interface';

export class SubscriptionCreatedEvent implements DomainEvent {
    public readonly dateTimeOccurred: Date;

    constructor(
        public readonly subscriptionId: string,
        public readonly customerId:     string,
        public readonly planId:         string
    ) {
        this.dateTimeOccurred = new Date();
    }

    getAggregateId(): string {
        return this.subscriptionId;
    }
    
}