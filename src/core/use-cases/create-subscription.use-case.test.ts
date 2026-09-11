import { InMemoryEventDispatcherFake } from "@core/ports/fakes/in-memory-event-dispatcher.fake.js"; 
import { InMemorySubscriptionRepositoryFake } from "@core/ports/fakes/in-memory-subscription-repository.fake.js";
import { beforeEach, describe, it, expect } from "vitest";
import { CreateSubscriptionUseCase } from "./create-subscription.use-case.js";
import { SubscriptionStatus } from "@core/domain/value-objects/subscription-status.vo.js";
import { SubscriptionCreatedEvent } from "@core/domain/events/subscription-created.event.js";

describe('CreateSubscriptionUseCase', () => {
    let subscriptionRepository: InMemorySubscriptionRepositoryFake;
    let eventDispatcher: InMemoryEventDispatcherFake;
    let sut : CreateSubscriptionUseCase;

    beforeEach(() => {
        subscriptionRepository = new InMemorySubscriptionRepositoryFake();
        eventDispatcher = new InMemoryEventDispatcherFake();
        sut = new CreateSubscriptionUseCase(subscriptionRepository, eventDispatcher);
    });

    it('should create and persist a new subscription in TRIAL status', async () => {
        const input = {
            id: "sub-001",
            customerId: "cust-001",
            planId: "plan-078",
            nextBillingDate: new Date("2026-10-01")
        };

        await sut.execute(input);

        const savedSubscription = await subscriptionRepository.findById(input.id);

        expect(savedSubscription).not.toBeNull();
        expect(savedSubscription?.id).toBe(input.id);
        expect(savedSubscription?.customerId).toBe(input.customerId);
        expect(savedSubscription?.status).toBe(SubscriptionStatus.TRIAL);
    });

    it('should dispatch SubscriptionCreatedEvent when subscription is created', async () => {
        const input = {
            id: "sub-001",
            customerId: "cust-001",
            planId: "plan-078",
            nextBillingDate: new Date("2026-10-01")
        };

        await sut.execute(input);

        expect(eventDispatcher.dispatcherEvents).toHaveLength(1);

        const dispatchedEvent = eventDispatcher.dispatcherEvents[0];
        expect(dispatchedEvent).toBeInstanceOf(SubscriptionCreatedEvent);
        expect((dispatchedEvent as SubscriptionCreatedEvent).subscriptionId).toBe(input.id);
    });

    it('should clear aggregate domain events after dispatching', async () => {
        const input = {
            id: "sub-001",
            customerId: "cust-001",
            planId: "plan-078",
            nextBillingDate: new Date("2026-10-01")
        };

        await sut.execute(input);

        const savedSubscription = await subscriptionRepository.findById(input.id);
        expect(savedSubscription?.domainEvents).toHaveLength(0);
    });
});