import { describe, it, expect, beforeEach, vi } from "vitest";
import { CreateSubscriptionUseCase } from "@core/use-cases/create-subscription.use-case";
import { SubscriptionRepositoryPort } from "@core/ports/subscription-repository.port";
import { OutboxMessageInput, OutboxWriterPort } from "@core/ports/outbox.port";
import { TransactionalContext, UnitOfWorkPort } from "@core/ports/unit-of-work.port";
import { Subscription } from "@core/domain/aggregates/subscription.aggregate";

describe('CreateSubscriptionUseCase Unit Tests', () => {
    let txSubscriptionRepository: SubscriptionRepositoryPort;
    let outboxWriter: OutboxWriterPort;
    let unitOfWork: UnitOfWorkPort;
    let sut: CreateSubscriptionUseCase;

    beforeEach(() => {
        txSubscriptionRepository = {
            findById: vi.fn(),
            save: vi.fn().mockResolvedValue(undefined),
        };

        outboxWriter = {
            saveEvents: vi.fn().mockResolvedValue(undefined),
        };

        unitOfWork = {
            runInTransaction: vi.fn(
                async <T>(work: (context: TransactionalContext) => Promise<T>): Promise<T> => {
                    return work({
                        subscriptionRepository: txSubscriptionRepository,
                        outboxWriter,
                    });
                } 
            ) as UnitOfWorkPort['runInTransaction']
        };

        sut = new CreateSubscriptionUseCase(unitOfWork);
    });

    it('should create subscription, persist it, and save SubscriptionCreatedEvent in outbox atomically', async () => {
        const executionOrder: string[] = [];
        const nextBillingDate = new Date('2027-01-17T00:00:00.000Z');

        let createdSubscription!: Subscription;
        let clearEventsSpy!: ReturnType<typeof vi.spyOn>;

        const originalCreated = Subscription.create.bind(Subscription);
        const createSpy = vi
            .spyOn(Subscription, 'create')
            .mockImplementationOnce((id, customerId, planId, billingDate) => {
                createdSubscription = originalCreated(id, customerId, planId, billingDate);
                clearEventsSpy = vi.spyOn(createdSubscription, 'clearEvents');
                return createdSubscription;
            });

        vi.mocked(unitOfWork.runInTransaction).mockImplementation(
            async <T>(work: (context: TransactionalContext) => Promise<T>): Promise<T> => {
                executionOrder.push('transaction:start');
                const result = await work({
                    subscriptionRepository: txSubscriptionRepository,
                    outboxWriter,
                });
                executionOrder.push('transaction:end');
                return result;
            }
        );

        vi.mocked(txSubscriptionRepository.save).mockImplementation(async () => {
            executionOrder.push('txRepository.save')
        });

        vi.mocked(outboxWriter.saveEvents).mockImplementation(async () => {
            executionOrder.push('outboxWriter.saveEvents')
        });
        
        await sut.execute({
            id: 'sub-001',
            customerId: 'cust-001',
            planId: 'plan-pro',
            nextBillingDate,
        });

        expect(createSpy).toHaveBeenCalledTimes(1);
        expect(createSpy).toHaveBeenCalledWith(
            'sub-001',
            'cust-001',
            'plan-pro',
            nextBillingDate
        );

        expect(unitOfWork.runInTransaction).toHaveBeenCalledTimes(1);
        expect(txSubscriptionRepository.save).toHaveBeenCalledTimes(1);
        expect(txSubscriptionRepository.save).toHaveBeenCalledWith(createdSubscription);

        expect(outboxWriter.saveEvents).toHaveBeenCalledTimes(1);

        const savedOutboxEvents = vi.mocked(outboxWriter.saveEvents)
            .mock.calls[0][0] as OutboxMessageInput[];

        expect(savedOutboxEvents).toHaveLength(1);
        expect(savedOutboxEvents[0]).toMatchObject({
            aggregateType: 'subscription',
            aggregateId: 'sub-001',
            eventType: 'SubscriptionCreatedEvent',
        });

        expect(executionOrder).toEqual([
            'transaction:start',
            'txRepository.save',
            'outboxWriter.saveEvents',
            'transaction:end',
        ]);

        expect(clearEventsSpy).toHaveBeenCalledTimes(1);
        expect(createdSubscription.domainEvents).toHaveLength(0);
    });

    it('should propagate error and not clear events if saving to outbox fails', async () => {
        const createSpy = vi.spyOn(Subscription, 'create');

        vi.mocked(outboxWriter.saveEvents).mockRejectedValue(
            new Error('Failed to write outbox events')
        );

        await expect(
            sut.execute({
                id: 'sub-002',
                customerId: 'cust-002',
                planId: 'plan-starter',
                nextBillingDate: new Date('2027-01-17T00:00:00.000Z'),
            })
        ).rejects.toThrow('Failed to write outbox events');

        const createdSubscription = createSpy.mock.results[0]?.value as Subscription;
        const clearEventsSpy = vi.spyOn(createdSubscription, 'clearEvents');

        expect(txSubscriptionRepository.save).toHaveBeenCalledTimes(1);
        expect(outboxWriter.saveEvents).toHaveBeenCalledTimes(1);
        expect(clearEventsSpy).not.toHaveBeenCalled();
    });
});
