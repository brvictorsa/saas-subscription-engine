import { DomainEvent } from "./domain-event.interface.js";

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