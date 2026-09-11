import { SubscriptionStatus } from "../value-objects/ubscription-status.vo.js";
import { DomainEvent } from "../events/domain-event.interface.js";
import { SubscriptionCreatedEvent } from "../events/subscription-created.event.js";

export class Subscription {

    private _status: SubscriptionStatus;
    private _domainEvents: DomainEvent[] = [];

    constructor(
        private readonly id: string,
        private readonly customerId: string,
        private readonly planId: string,
        private readonly nextBillingDate: Date,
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

        // Adds domain event
        subscription.addDomainEvent(
            new SubscriptionCreatedEvent(id, customerId, planId));

        return subscription;
    }

    public cancel(): void {
        if(this._status === SubscriptionStatus.CANCELED){
            throw new Error("Subscription is already canceled.");
        }
    }

    public get subscriptionId(): string {
        return this.id;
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