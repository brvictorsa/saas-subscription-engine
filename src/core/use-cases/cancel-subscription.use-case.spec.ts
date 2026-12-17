import { describe, it, expect, beforeEach, vi } from "vitest";
import { CancelSubscriptionUseCase } from "@core/use-cases/cancel-subscription.use-case";
import { SubscriptionRepositoryPort } from "@core/ports/subscription-repository.port";
import { OutboxMessageInput, OutboxWriterPort } from "@core/ports/outbox.port";
import { TransactionalContext, UnitOfWorkPort } from "@core/ports/unit-of-work.port";
import { Subscription } from "@core/domain/aggregates/subscription.aggregate";

describe('CancelSubscriptionUseCase Unit Tests', () => {
    let subscriptionRepository: SubscriptionRepositoryPort;
    let txSubscriptionRepository: SubscriptionRepositoryPort;
    let outboxWriter: OutboxWriterPort;
    let unitOfWork: UnitOfWorkPort;
    let sut: CancelSubscriptionUseCase;

    beforeEach(() => {
        subscriptionRepository = {
            findById: vi.fn(),
            save: vi.fn(),
        };

        txSubscriptionRepository = {
            findById: vi.fn(),
            save: vi.fn(),
        };

        outboxWriter = {
            saveEvents: vi.fn().mockResolvedValue(undefined),
        };

        unitOfWork = {
            runInTransaction: vi.fn(
                async<T> (work: (context: TransactionalContext) => Promise<T>): Promise<T> => {
                    return work({
                        subscriptionRepository: txSubscriptionRepository,
                        outboxWriter,
                    });
                }
            ) as UnitOfWorkPort['runInTransaction'],
        };

        sut = new CancelSubscriptionUseCase(subscriptionRepository, unitOfWork);
    });

    it('should throw "Subscription not found." when subscription does not exist', async () => {
        vi.mocked(subscriptionRepository.findById).mockResolvedValue(null);

        await expect(
            sut.execute({ subscriptionId: 'non-existing-id' })
        ).rejects.toThrow('Subscription not found.')
    });

    it('should cancel subscription, persist changes, and save events in outbox atomically', async () => {
        const subscription = Subscription.create(
            'sub-123',
            'cust-456',
            'plan-pro',
            new Date('2027-01-17T00:00:00.000Z')
        );

        subscription.clearEvents();

        const executionOrder: string[] = [];

        vi.mocked(subscriptionRepository.findById).mockResolvedValue(subscription);

        vi.mocked(unitOfWork.runInTransaction).mockImplementation(async (work) => {
            executionOrder.push('transaction:start');
            const result = await work({
                subscriptionRepository: txSubscriptionRepository,
                outboxWriter,
            });
            executionOrder.push('transaction:end');
            return result;
        });

        vi.mocked(txSubscriptionRepository.save).mockImplementation(async () => {
            executionOrder.push('txRepository.save')
        });

        vi.mocked(outboxWriter.saveEvents).mockImplementation(async () => {
            executionOrder.push('outboxWriter.saveEvents')
        });

        const clearEventsSpy = vi.spyOn(subscription, 'clearEvents');

        await sut.execute({ subscriptionId: 'sub-123' });

        expect(unitOfWork.runInTransaction).toHaveBeenCalledTimes(1);
        expect(txSubscriptionRepository.save).toHaveBeenCalledTimes(1);
        expect(txSubscriptionRepository.save).toHaveBeenCalledWith(subscription);

        expect(outboxWriter.saveEvents).toHaveBeenCalledTimes(1);

        const savedOutboxEvents = vi.mocked(outboxWriter.saveEvents)
            .mock.calls[0][0] as OutboxMessageInput[];

        expect(savedOutboxEvents).toHaveLength(1);
        expect(savedOutboxEvents[0]).toMatchObject({
            aggregateType: 'subscription',
            aggregateId: 'sub-123',
            eventType: 'SubscriptionCanceledEvent',
        });

        expect(executionOrder).toEqual([
            'transaction:start',
            'txRepository.save',
            'outboxWriter.saveEvents',
            'transaction:end',
        ]);

        expect(clearEventsSpy).toHaveBeenCalledTimes(1);
        expect(subscription.domainEvents).toHaveLength(0);
    });

    it('should not clear domain events if outbox persistence fails inside transaction', async () => {
        const subscription = Subscription.create(
            'sub-123',
            'cust-456',
            'plan-pro',
            new Date('2027-01-17T00:00:00.000Z')
        );

        subscription.clearEvents();

        vi.mocked(subscriptionRepository.findById).mockResolvedValue(subscription);
        vi.mocked(outboxWriter.saveEvents).mockRejectedValue(
            new Error('Outbox write error')
        );

        const clearEventsSpy = vi.spyOn(subscription, 'clearEvents');

        await expect(
            sut.execute({ subscriptionId: 'sub-123' })
        ).rejects.toThrow('Outbox write error');

        expect(txSubscriptionRepository.save).toHaveBeenCalledTimes(1);
        expect(outboxWriter.saveEvents).toHaveBeenCalledTimes(1);
        expect(clearEventsSpy).not.toHaveBeenCalled();
    });
});


// describe('CancelSubscriptionUseCase Unit Tests', () => {
//     let subscriptionRepository: InMemorySubscriptionRepositoryFake;
//     let eventDispatcher: InMemoryEventDispatcherFake;
//     let sut: CancelSubscriptionUseCase;

//     beforeEach(() => {
//         subscriptionRepository = new InMemorySubscriptionRepositoryFake();
//         eventDispatcher = new InMemoryEventDispatcherFake();
//         sut = new CancelSubscriptionUseCase(
//             subscriptionRepository,
//             eventDispatcher
//         );
//     });

//     it('should cancel an existing subscription and dispatch SubscriptionCanceledEvent ', async () => {
//         const existingSubscription = Subscription.create(
//             'sub-123',
//             'cust-456',
//             'plan-789',
//             new Date('2026-11-06')
//         );
    
//         existingSubscription.clearEvents();
//         await subscriptionRepository.save(existingSubscription);

//         await sut.execute({ subscriptionId: existingSubscription.id });

//         const updatedSubscription = await subscriptionRepository.findById(existingSubscription.id);

//         expect(updatedSubscription?.status).toBe(SubscriptionStatus.CANCELED);
//         expect(eventDispatcher.dispatchedEvents).toHaveLength(1);

//         const dispatchedEvent = eventDispatcher.dispatchedEvents[0];
//         expect(dispatchedEvent).toBeInstanceOf(SubscriptionCanceledEvent);
//         expect((dispatchedEvent as SubscriptionCanceledEvent).subscriptionId).toBe(existingSubscription.id);
        
//         expect(updatedSubscription?.domainEvents).toHaveLength(0);
//     });

//     it('should throw an error if subscription does not exist', async () => {
//         await expect(sut.execute({ subscriptionId: 'non-existing-id'})).rejects.toThrow(
//             'Subscription not found.'
//         );
//     });

//     it('should throw an error when attempting to cancel an already canceled subscription', async() => {
//         const existingSubscription = Subscription.create(
//             'sub-123',
//             'cust-456',
//             'plan-789',
//             new Date('2026-11-06')
//         );

//         existingSubscription.cancel();
//         existingSubscription.clearEvents();
//         await subscriptionRepository.save(existingSubscription);

//         await expect(sut.execute({ subscriptionId: existingSubscription.id})).rejects.toThrow(
//             'Subscription is already canceled'
//         );
//     });
// });