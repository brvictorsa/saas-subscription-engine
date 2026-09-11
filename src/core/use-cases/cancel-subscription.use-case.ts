import { SubscriptionRepositoryPort } from '../ports/subscription-repository.port.js';
import { EventDispatcherPort } from '../ports/event-dispatcher.port.js';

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