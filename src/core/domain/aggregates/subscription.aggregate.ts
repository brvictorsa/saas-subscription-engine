import { SubscriptionStatus } from "../value-objects/subscription-status.vo.js";
import { DomainEvent } from "../events/domain-event.interface.js";
import { SubscriptionCreatedEvent } from "../events/subscription-created.event.js";
import { SubscriptionCanceledEvent } from "../events/subscription-canceled.event.js";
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
        id: string,
        customerId: string,
        planId: string,
        nextBillingDate: Date
    ): Subscription {

        const subscription = new Subscription(
            id,
            customerId,
            planId,
            nextBillingDate
        );

        // Adds domain event 'created'
        subscription.addDomainEvent(
            new SubscriptionCreatedEvent(id, customerId, planId));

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