import { describe, it, expect, beforeEach } from "vitest";
import { InMemorySubscriptionRepositoryFake } from "@core/ports/fakes/in-memory-subscription-repository.fake"
import { InMemoryEventDispatcherFake } from "@core/ports/fakes/in-memory-event-dispatcher.fake";
import { CancelSubscriptionUseCase } from "@core/use-cases/cancel-subscription.use-case";
import { Subscription } from "@core/domain/aggregates/subscription.aggregate";
import { SubscriptionStatus } from "@core/domain/value-objects/subscription-status.vo";
import { SubscriptionCanceledEvent } from "@core/domain/events/subscription-canceled.event";


describe('CancelSubscriptionUseCase Unit Tests', () => {
    let subscriptionRepository: InMemorySubscriptionRepositoryFake;
    let eventDispatcher: InMemoryEventDispatcherFake;
    let sut: CancelSubscriptionUseCase;

    beforeEach(() => {
        subscriptionRepository = new InMemorySubscriptionRepositoryFake();
        eventDispatcher = new InMemoryEventDispatcherFake();
        sut = new CancelSubscriptionUseCase(
            subscriptionRepository,
            eventDispatcher
        );
    });

    it('should cancel an existing subscription and dispatch SubscriptionCanceledEvent ', async () => {
        const existingSubscription = Subscription.create(
            'sub-123',
            'cust-456',
            'plan-789',
            new Date('2026-11-06')
        );
    
        existingSubscription.clearEvents();
        await subscriptionRepository.save(existingSubscription);

        await sut.execute({ subscriptionId: existingSubscription.id });

        const updatedSubscription = await subscriptionRepository.findById(existingSubscription.id);

        expect(updatedSubscription?.status).toBe(SubscriptionStatus.CANCELED);
        expect(eventDispatcher.dispatchedEvents).toHaveLength(1);

        const dispatchedEvent = eventDispatcher.dispatchedEvents[0];
        expect(dispatchedEvent).toBeInstanceOf(SubscriptionCanceledEvent);
        expect((dispatchedEvent as SubscriptionCanceledEvent).subscriptionId).toBe(existingSubscription.id);
        
        expect(updatedSubscription?.domainEvents).toHaveLength(0);
    });

    it('should throw an error if subscription does not exist', async () => {
        await expect(sut.execute({ subscriptionId: 'non-existing-id'})).rejects.toThrow(
            'Subscription not found.'
        );
    });

    it('should throw an error when attempting to cancel an already canceled subscription', async() => {
        const existingSubscription = Subscription.create(
            'sub-123',
            'cust-456',
            'plan-789',
            new Date('2026-11-06')
        );

        existingSubscription.cancel();
        existingSubscription.clearEvents();
        await subscriptionRepository.save(existingSubscription);

        await expect(sut.execute({ subscriptionId: existingSubscription.id})).rejects.toThrow(
            'Subscription is already canceled'
        );
    });
});