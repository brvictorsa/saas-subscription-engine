import { describe, it, expect, beforeEach } from 'vitest';
import { CreateSubscriptionUseCase } from '@core/use-cases/create-subscription.use-case.js';
import { InMemorySubscriptionRepositoryFake } from '@core/ports/fakes/in-memory-subscription-repository.fake.js';
import { InMemoryEventDispatcherFake } from '@core/ports/fakes/in-memory-event-dispatcher.fake.js';
import { InMemoryGatewayNotificationFake } from '@core/ports/fakes/in-memory-notification-gateway.fake.js';
import { SendWelcomeEmailOnSubscriptionCreatedHandler } from './send-welcome-email-on-subscription-created.handler.js';
import { SubscriptionCreatedEvent } from '@core/domain/events/subscription-created.event.js';

describe('SendWelcomeEmailOnSubscriptionCreatedHandler Integration', () => {
    let subscriptionRepository: InMemorySubscriptionRepositoryFake;
    let eventDispatcher: InMemoryEventDispatcherFake;
    let notificationGateway: InMemoryGatewayNotificationFake;
    let createSubscriptionUseCase: CreateSubscriptionUseCase;

    beforeEach(() => {
        subscriptionRepository = new InMemorySubscriptionRepositoryFake();
        eventDispatcher = new InMemoryEventDispatcherFake();
        notificationGateway = new InMemoryGatewayNotificationFake();

        const welcomeEmailHandler = new SendWelcomeEmailOnSubscriptionCreatedHandler(notificationGateway);

        eventDispatcher.register(SubscriptionCreatedEvent.name, welcomeEmailHandler);

        createSubscriptionUseCase = new CreateSubscriptionUseCase(
            subscriptionRepository, 
            eventDispatcher);
    });

    it('should trigger welcome email when a subscription is created', async () => {
        await createSubscriptionUseCase.execute({
            id: 'sub-123',
            customerId: 'customer@example.com',
            planId: 'pro-plan',
            nextBillingDate: new Date('2026-10-01'),
        });

        expect(notificationGateway.sentEmails).toHaveLength(1);
        expect(notificationGateway.sentEmails[0].to).toBe('customer@example.com');
        expect(notificationGateway.sentEmails[0].subject).toBe('Welcome to SaaS Platform!');
    });
});