import { Subscription } from "@core/domain/aggregates/subscription.aggregate.js";

export interface SubscriptionRepositoryPort {
    save(subscription: Subscription): Promise<void>,
    findById(id: string): Promise<Subscription | null>
}
