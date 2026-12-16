import { Channel } from 'amqplib';

export interface QueueBindingConfig {
    queue: string;
    routingKey: string;
}

export const SUBSCRIPTION_EVENT_QUEUES: QueueBindingConfig[] = [
    {
        queue: 'subscription-created-event',
        routingKey: 'SubscriptionCreatedEvent'
    },
    {
        queue: 'subscription-canceled-event',
        routingKey: 'SubscriptionCanceledEvent'
    },
];

export async function assertSubscriptionQueues(
    channel: Channel,
    exchange: string,
    exchangeType: 'topic' | 'direct' | 'fanout', 
    queues: QueueBindingConfig[] = SUBSCRIPTION_EVENT_QUEUES
): Promise<void> {
    await channel.assertExchange(exchange, exchangeType, { durable: true });

    for(const item of queues){
        await channel.assertQueue(item.queue, { durable: true });
        await channel.bindQueue(item.queue, exchange, item.routingKey);
    }
}