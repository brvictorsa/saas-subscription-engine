import { DomainEvent } from '@core/domain/events/domain-event.interface';

export class SubscriptionCanceledEvent implements DomainEvent {
    public readonly dateTimeOccurred: Date;

    constructor(
        public readonly subscriptionId: string,
        public readonly customerId: string 
    ){
        this.dateTimeOccurred = new Date();
    }

    getAggregateId(): string {
        return this.subscriptionId;
    }
    
}