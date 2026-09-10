import { Subscription } from "@core/domain/aggregates/subscription.aggregate.js";
import { SubscriptionRepositoryPort } from "@core/ports/subscription-repository.port.js";
import { EventDispatcherPort } from "@core/ports/event-dispatcher.port.js";

export interface CreateSubscriptionInputDto {
    id: string,
    customerId: string,
    planId: string,
    nextBillingDate: Date
}

export class CreateSubscriptionUseCase {
    
    constructor(
        private readonly subscriptionRepository: SubscriptionRepositoryPort,
        private readonly eventDispatcher: EventDispatcherPort
    ) {}

    async execute(input: CreateSubscriptionInputDto): Promise<void> {
        const subscription = Subscription.create(
            input.id,
            input.customerId,
            input.planId,
            input.nextBillingDate
        );

        await this.subscriptionRepository.save(subscription);

        await this.eventDispatcher.dispatch(subscription.domainEvents);

        subscription.clearEvents();
    }
}