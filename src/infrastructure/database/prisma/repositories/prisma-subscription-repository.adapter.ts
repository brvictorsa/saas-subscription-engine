import { Subscription } from "@core/domain/aggregates/subscription.aggregate";
import { SubscriptionRepositoryPort } from "@core/ports/subscription-repository.port";
import { PrismaSubscriptionMapper } from "@infrastructure/database/prisma/mappers/prisma-subscription.mapper";
import { PostgresClient } from "@prisma/orm-postgres/runtime";
import { Contract } from "@prisma/contract";
import { NoCollectionClasses } from "@prisma/orm-postgres/orm-client";

export class PrismaSubscriptionRepositoryAdapter implements SubscriptionRepositoryPort {

    constructor(private readonly prismaDb: PostgresClient<Contract, NoCollectionClasses>) {}

    async save(subscription: Subscription): Promise<void> {
        const data = PrismaSubscriptionMapper.toPersistence(subscription);
        const operationDate = new Date();
        
        await this.prismaDb.orm.public.SubscriptionModel.upsert({
            create: {
                id: data.id,
                customerId: data.customerId,
                planId: data.planId,
                nextBillingDate: data.nextBillingDate,
                status: 'TRIAL',
                createdAt: operationDate,
                updatedAt: operationDate,
            },
            update: {
                customerId: data.customerId,
                planId: data.planId,
                nextBillingDate: data.nextBillingDate,
                status: data.status,
                updatedAt: new Date()
            },
            conflictOn: {
                id: data.id
            }
        });
    }
    
    async findById(id: string): Promise<Subscription | null> {
        const raw = await this.prismaDb.orm.public.SubscriptionModel
            .where({ id })
            .first();

        if(!raw) return null;

        return PrismaSubscriptionMapper.toDomain(raw);
    }

}

