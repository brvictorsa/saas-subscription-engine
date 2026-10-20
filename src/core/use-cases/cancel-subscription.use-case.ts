import { SubscriptionRepositoryPort } from '@core/ports/subscription-repository.port';
import { EventDispatcherPort } from '@core/ports/event-dispatcher.port';

export interface CancelSubscriptionInputDto {
    subscriptionId: string;
}

export class CancelSubscriptionUseCase {
    constructor(
        private readonly subscriptionRepository: SubscriptionRepositoryPort,
        private readonly eventDispatcher: EventDispatcherPort
    ){}

    async execute(input: CancelSubscriptionInputDto): Promise<void> {
        const subscription = await this.subscriptionRepository.findById(input.subscriptionId);

        if(!subscription){
            throw new Error("Subscription not found.");
        }

        subscription.cancel();

        await this.subscriptionRepository.save(subscription);
        await this.eventDispatcher.dispatch(subscription.domainEvents);

        subscription.clearEvents();
    }
}