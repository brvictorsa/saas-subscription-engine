import { Subscription } from "@core/domain/aggregates/subscription.aggregate.js";
import { SubscriptionRepositoryPort } from "../subscription-repository.port.js";

export class InMemorySubscriptionRepositoryFake implements SubscriptionRepositoryPort {
    public subscriptions: Subscription[] = [];
    
    async save(subscription: Subscription): Promise<void> {
        const index = this.subscriptions.findIndex(item => item.subscriptionId == subscription.subscriptionId);

        if(index >= 0){
            this.subscriptions[index] = subscription;
        } else {
            this.subscriptions.push(subscription);
        }
    }

    async findById(id: string): Promise<Subscription | null> {
        const subscription = this.subscriptions.find(item => item.subscriptionId === id);
        return subscription ?? null;
    }
    
}
