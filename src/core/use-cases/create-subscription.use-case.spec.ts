import { describe, it, expect, beforeEach } from "vitest";
import { CreateSubscriptionUseCase } from "@core/use-cases/create-subscription.use-case";
import { InMemorySubscriptionRepositoryFake } from "@core/ports/fakes/in-memory-subscription-repository.fake";
import { InMemoryEventDispatcherFake } from "@core/ports/fakes/in-memory-event-dispatcher.fake";
import { SubscriptionStatus } from '@core/domain/value-objects/subscription-status.vo';
import { SubscriptionCreatedEvent } from '@core/domain/events/subscription-created.event';

describe('CreateSubscriptionUseCase Unit Tests', () => {
    let subscriptionRepository: InMemorySubscriptionRepositoryFake;
    let eventDispatcher: InMemoryEventDispatcherFake;
    let sut: CreateSubscriptionUseCase;

    beforeEach(() => {
        subscriptionRepository = new InMemorySubscriptionRepositoryFake();
        eventDispatcher = new InMemoryEventDispatcherFake();
        sut = new CreateSubscriptionUseCase(
            subscriptionRepository,
            eventDispatcher
        );
    });

    it('should create and persist a new subscription in TRIAL status', async () => {
        const input = {
            id: 'sub-123',
            customerId: 'cust-456',
            planId: 'plan-789',
            nextBillingDate: new Date('2026-10-01'),
        };

        sut.execute(input);

        const savedSubscription = await subscriptionRepository.findById(input.id);

        expect(savedSubscription).not.toBeNull();
        expect(savedSubscription?.id).toBe(input.id);
        expect(savedSubscription?.customerId).toBe(input.customerId);
        expect(savedSubscription?.planId).toBe(input.planId);
        expect(savedSubscription?.status).toBe(SubscriptionStatus.TRIAL);
    });

    it('should dispatch SubscriptionCreatedEvent when subscription is created', async () => {
        const input = {
            id: 'sub-123',
            customerId: 'cust-456',
            planId: 'plan-789',
            nextBillingDate: new Date('2026-10-01'),
        };

        await sut.execute(input);

        expect(eventDispatcher.dispatchedEvents).toHaveLength(1);
        
        const dispatchedEvent = eventDispatcher.dispatchedEvents[0];
        expect(dispatchedEvent).toBeInstanceOf(SubscriptionCreatedEvent);
        expect((dispatchedEvent as SubscriptionCreatedEvent).subscriptionId).toBe(input.id);
    });
});