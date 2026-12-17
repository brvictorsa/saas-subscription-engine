import { Subscription } from '@core/domain/aggregates/subscription.aggregate';
import { UnitOfWorkPort } from '@core/ports/unit-of-work.port';
import { mapDomainEventToOutboxInput } from '@core/ports/outbox.port';

export interface CreateSubscriptionInputDto {
    id: string,
    customerId: string,
    planId: string,
    nextBillingDate: Date
}

export class CreateSubscriptionUseCase {
    
    constructor(
        private readonly unitOfWork: UnitOfWorkPort
    ) {}

    async execute(input: CreateSubscriptionInputDto): Promise<void> {
        const subscription = Subscription.create(
            input.id,
            input.customerId,
            input.planId,
            input.nextBillingDate
        );

        await this.unitOfWork.runInTransaction(
            async ({ subscriptionRepository, outboxWriter }) => {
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