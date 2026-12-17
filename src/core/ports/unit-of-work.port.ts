import { OutboxWriterPort } from '@core/ports/outbox.port';
import { Subscription } from '@core/domain/aggregates/subscription.aggregate';

interface SubscriptionRepositoryPort {  
  save(subscription: Subscription): Promise<void>,
  findById(id: string): Promise<Subscription | null>
}

export interface TransactionalContext {
    subscriptionRepository: SubscriptionRepositoryPort,
    outboxWriter: OutboxWriterPort
}

export interface UnitOfWorkPort {
    runInTransaction<T>(
        work: (context: TransactionalContext) => Promise<T>
    ): Promise<T>;
}