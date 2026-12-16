import { v7 as uuidv7 } from 'uuid';
import { SubscriptionStatus } from '@core/domain/value-objects/subscription-status.vo';
import { DomainEvent } from '@core/domain/events/domain-event.interface';
import { SubscriptionCreatedEvent } from '@core/domain/events/subscription-created.event';
import { SubscriptionCanceledEvent } from '@core/domain/events/subscription-canceled.event';

export class Subscription {

    private _status: SubscriptionStatus;
    private _domainEvents: DomainEvent[] = [];

    constructor(
        public readonly id: string,
        public readonly customerId: string,
        public readonly planId: string,
        public readonly nextBillingDate: Date,
        status?: SubscriptionStatus
    ) {
        this._status = status ?? SubscriptionStatus.TRIAL;
    }

    static create(
        id: string | null,
        customerId: string,
        planId: string,
        nextBillingDate: Date
    ): Subscription {

        const generatedId = id ?? uuidv7();
        const subscription = new Subscription(
            generatedId,
            customerId,
            planId,
            nextBillingDate
        );

        // Adds domain event 'created'
        subscription.addDomainEvent(
            new SubscriptionCreatedEvent(generatedId, customerId, planId));

        return subscription;
    }

    public cancel(): void {
        if(this._status === SubscriptionStatus.CANCELED){
            throw new Error("Subscription is already canceled.");
        }

        this._status = SubscriptionStatus.CANCELED;

        //Adds domain event 'canceled'
        this.addDomainEvent(
            new SubscriptionCanceledEvent(this.id, this.customerId));
    }

    public get status(): SubscriptionStatus {
        return this._status;
    }

    public get domainEvents(): DomainEvent[] {
        return [...this._domainEvents];
    }

    public clearEvents(): void {
        this._domainEvents = [];
    }

    private addDomainEvent(event: DomainEvent): void {
        this._domainEvents.push(event);
    } 
}