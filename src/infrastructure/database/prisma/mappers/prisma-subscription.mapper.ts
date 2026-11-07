import { Subscription } from "@core/domain/aggregates/subscription.aggregate";
import { SubscriptionStatus } from "@core/domain/value-objects/subscription-status.vo";
import { Models } from "@prisma/contract";

export type PrismaSubscription = Models.public_SubscriptionModel;

export class SubscriptionPrismaMapper {
    static toDomain(raw: PrismaSubscription): Subscription {
        return new Subscription(
            raw.id,
            raw.customerId,
            raw.planId, 
            raw.nextBillingDate,
            raw.status as SubscriptionStatus
        );
    }

    static toPersistence(subscription: Subscription) {
        return {
            id: subscription.id,
            customerId: subscription.customerId,
            planId: subscription.planId,
            status: subscription.status,
            nextBillingDate: subscription.nextBillingDate
        }
    }
}