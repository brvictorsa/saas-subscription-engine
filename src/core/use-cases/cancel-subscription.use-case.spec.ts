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
