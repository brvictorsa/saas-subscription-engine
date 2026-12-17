import { SubscriptionRepositoryPort } from '@core/ports/subscription-repository.port';
import { UnitOfWorkPort } from '@core/ports/unit-of-work.port';
import { mapDomainEventToOutboxInput } from '@core/ports/outbox.port';
export interface CancelSubscriptionInputDto {
    subscriptionId: string;
}

export class CancelSubscriptionUseCase {
    constructor(
        private readonly subscriptionRepository: SubscriptionRepositoryPort,
        private readonly unitOfWork: UnitOfWorkPort
    ){}

    async execute(input: CancelSubscriptionInputDto): Promise<void> {
        const subscription = await this.subscriptionRepository.findById(input.subscriptionId);

        if(!subscription){
            throw new Error("Subscription not found.");
        }

        subscription.cancel();

        await this.unitOfWork.runInTransaction(
            async ({ subscriptionRepository, outboxWriter}) => {
                await subscriptionRepository.save(subscription);

                const hasEvents = subscription.domainEvents.length > 0;

                if(hasEvents){
                    const outboxEvents = subscription.domainEvents.map(
                        event => mapDomainEventToOutboxInput(event, 'subscription')
                    );

                    await outboxWriter.saveEvents(outboxEvents);
                }
            }
        );

        subscription.clearEvents();
    }
}