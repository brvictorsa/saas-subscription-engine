 import { describe, it, expect, beforeEach,  afterAll } from 'vitest';
 import { PrismaSubscriptionRepositoryAdapter } from './prisma-subscription-repository.adapter';
import { Subscription } from '../../../../core/domain/aggregates/subscription.aggregate';
import { SubscriptionStatus } from '../../../../core/domain/value-objects/subscription-status.vo';
import { prisma } from '../prisma-client'; 

describe('PrismaSubscriptionRepositoryAdapter Integration Tests', async () => {
    let sut: PrismaSubscriptionRepositoryAdapter;

    await prisma.connect();

    beforeEach(async () => {
        sut = new PrismaSubscriptionRepositoryAdapter(prisma);
    });

    afterAll(async () => {
        await prisma.close();
    });

    it('should save a new subscription and find it by id', async() => {
        const subscription = Subscription.create(
            'sub-uuid-123',
            'cust-uuid-456',
            'plan-uuid-789',
            new Date('2026-12-31T00:00:00.000Z')
        );

        await sut.save(subscription);

        const foundSubscription = await sut.findById('sub-uuid-123');

        expect(foundSubscription).not.toBeNull();
        expect(foundSubscription?.id).toBe('sub-uuid-123'); 
        expect(foundSubscription?.customerId).toBe('cust-uuid-456');
        expect(foundSubscription?.planId).toBe('plan-uuid-789');
        expect(foundSubscription?.status).toBe(SubscriptionStatus.TRIAL);
    });

    it('should update an existing subscription successfully (upsert behavior)', async () => {
        const subscription = Subscription.create(
            'sub-uuid-123',
            'cust-uuid-456',
            'plan-uuid-789',
            new Date('2026-12-31T00:00:00.000Z')
        );

        await sut.save(subscription);

        subscription.cancel();

        await sut.save(subscription);

        const updatedSubscription = await sut.findById('sub-uuid-123');
        
        expect(updatedSubscription).not.toBeNull();
        expect(updatedSubscription?.status).toBe(SubscriptionStatus.CANCELED);
    });

    it('should return null when subscription id does not exist', async () => {
        const foundSubscription = await sut.findById('non-existing-id');

        expect(foundSubscription).toBeNull();
    });
});


