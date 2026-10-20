import { describe, it, expect, beforeEach } from 'vitest';
import { CreateSubscriptionUseCase } from '@core/use-cases/create-subscription.use-case';
import { InMemorySubscriptionRepositoryFake } from '@core/ports/fakes/in-memory-subscription-repository.fake';
import { InMemoryEventDispatcherFake } from '@core/ports/fakes/in-memory-event-dispatcher.fake';
import { InMemoryNotificationGatewayFake } from '@core/ports/fakes/in-memory-notification-gateway.fake';
import { SendWelcomeEmailOnSubscriptionCreatedHandler } from '@core/application/handlers/send-welcome-email-on-subscription-created.handler';
import { SubscriptionCreatedEvent } from '@core/domain/events/subscription-created.event';

describe('SendWelcomeEmailOnSubscriptionCreatedHandler Integration', () => {
    let subscriptionRepository: InMemorySubscriptionRepositoryFake;
    let eventDispatcher: InMemoryEventDispatcherFake;
    let notificationGateway: InMemoryNotificationGatewayFake;
    let createSubscriptionUseCase: CreateSubscriptionUseCase;

    beforeEach(() => {
        subscriptionRepository = new InMemorySubscriptionRepositoryFake();
        eventDispatcher        = new InMemoryEventDispatcherFake();
        notificationGateway    = new InMemoryNotificationGatewayFake();

        const welcomeEmailHandler = new SendWelcomeEmailOnSubscriptionCreatedHandler(notificationGateway);

        // Handler register    
        eventDispatcher.register(SubscriptionCreatedEvent.name, welcomeEmailHandler);

        // Use case
        createSubscriptionUseCase = new CreateSubscriptionUseCase(
            subscriptionRepository,
            eventDispatcher
        );
    });

    it('should trigger welcome email when a subscription is created', async () => {
        await createSubscriptionUseCase.execute({
            id: 'sub-123',
            customerId: 'customer@example.com',
            planId: 'pro-plan',
            nextBillingDate: new Date('2026-10-01')
        });

        expect(notificationGateway.sentEmails).toHaveLength(1);
        expect(notificationGateway.sentEmails[0].to).toBe('customer@example.com');
        expect(notificationGateway.sentEmails[0].subject).toBe('Welcome to Saas Platform!');
    });
});