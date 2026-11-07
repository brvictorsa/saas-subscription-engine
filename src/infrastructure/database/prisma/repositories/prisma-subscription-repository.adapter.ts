import { PrismaClient } from "@prisma/client/extension";
import { Subscription } from "@core/domain/aggregates/subscription.aggregate";
import { SubscriptionRepositoryPort } from "@core/ports/subscription-repository.port";
import { PrismaSubscriptionMapper } from './../mappers/prisma-subscription.mapper';

export class PrismaSubscriptionRepositoryAdapter implements SubscriptionRepositoryPort {

    constructor(private readonly prisma: PrismaClient) {}

    async save(subscription: Subscription): Promise<void> {
        const data = PrismaSubscriptionMapper.toPersistence(subscription);

        await this.prisma.subscriptionModel.upsert({
            where: { id: data.id },
            update: data,
            create: data
        });
    }
    
    async findById(id: string): Promise<Subscription | null> {
        const raw = await this.prisma.subscriptionModel.findUnique({
            where: { id }
        });

        if(!raw) return null;

        return PrismaSubscriptionMapper.toDomain(raw);
    }

}

