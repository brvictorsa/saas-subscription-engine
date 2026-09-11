import { describe, it, expect, beforeEach } from 'vitest';
import { CancelSubscriptionUseCase } from './cancel-subscription.use-case.js';
import { InMemorySubscriptionRepositoryFake } from '../ports/fakes/in-memory-subscription-repository.fake.js';
import { InMemoryEventDispatcherFake } from '../ports/fakes/in-memory-event-dispatcher.fake.js';
import { Subscription } from '../domain/aggregates/subscription.aggregate.js';
import { SubscriptionStatus } from '../domain/value-objects/subscription-status.vo.js';
import { SubscriptionCanceledEvent } from '../domain/events/subscription-canceled.event.js';
import { inspect } from 'util';

describe('CancelSubscriptionUseCase Unit Tests', () => {
    let subscriptionRepository: InMemorySubscriptionRepositoryFake;
    let eventDispatcher: InMemoryEventDispatcherFake;
    let sut: CancelSubscriptionUseCase;

    beforeEach(() => {
        subscriptionRepository = new InMemorySubscriptionRepositoryFake();
        eventDispatcher = new InMemoryEventDispatcherFake();
        sut = new CancelSubscriptionUseCase(subscriptionRepository, eventDispatcher);
    });

    it('should cancel an existing subscription and dispatch SubscriptionCanceledEvent', async () => {
        const existingSubscription = Subscription.create(
            'sub-123',
            'cust-456',
            'plan-789',
            new Date('2026-10-01')
        );

        existingSubscription.clearEvents();
        await subscriptionRepository.save(existingSubscription);

        await sut.execute({ subscriptionId: "sub-123"});

        const updatedSubscription = await subscriptionRepository.findById('sub-123');

        expect(updatedSubscription?.status).toBe(SubscriptionStatus.CANCELED);
        expect(eventDispatcher.dispatcherEvents).toHaveLength(1);


        const dispatchedEvent = eventDispatcher.dispatcherEvents[0];
        expect(dispatchedEvent).toBeInstanceOf(SubscriptionCanceledEvent);
        expect((dispatchedEvent as SubscriptionCanceledEvent).subscriptionId).toBe('sub-123');
        expect(updatedSubscription?.domainEvents).toHaveLength(0);
    });

    it('should throw an error if subscription does not exist', async () => {
        await expect(sut.execute({ subscriptionId: 'non-existing-id' }))
                .rejects.toThrow('Subscription not found.');
    });

    it('should throw an error when attempting to cancel an already canceled subscription', async () => {
        const existingSubscription = Subscription.create(
            'sub-123',
            'cust-456',
            'plan-789',
            new Date('2026-10-01')
        );

        existingSubscription.cancel();
        existingSubscription.clearEvents();
        await subscriptionRepository.save(existingSubscription);

        await expect(sut.execute({ subscriptionId: 'sub-123' })).rejects.toThrow(
            'Subscription is already canceled.'
        );
    });
});