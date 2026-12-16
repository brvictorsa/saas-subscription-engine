import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import amqp, { Channel, ChannelModel, ConsumeMessage } from 'amqplib';
import { RabbitMqEventDispatcherAdapter } from '@infrastructure/messaging/rabbitmq/rabbitmq-event-dispatcher.adapter';
import { DomainEvent } from "@core/domain/events/domain-event.interface";

class SubscriptionCanceledTestEvent implements DomainEvent {
    public readonly dateTimeOccurred: Date;

    constructor(
        public readonly subscriptionId: string,
        public readonly reason: string,
    ){
        this.dateTimeOccurred = new Date();
    }

    getAggregateId(): string {
        return this.subscriptionId;
    }    
}

const RABBITMQ_URL = process.env.RABBITMQ_TEST_URL ??
    "amqp:app_tester@@localhost:5672/saas_subscription_dev";

const TEST_EXCHANGE = 'saas.subscriptions.events.test';

describe('RabbitMqEventDispatcherAdapter (Integration)', () => {
    let sut: RabbitMqEventDispatcherAdapter;
    let consumerConnection: ChannelModel;
    let consumerChannel: Channel;
    let queueName: string;

    beforeAll(async () => {
        sut = new RabbitMqEventDispatcherAdapter({
            url: RABBITMQ_URL,
            exchange: TEST_EXCHANGE,
            exchangeType: 'topic',
        });

        await sut.connect();

        consumerConnection = await amqp.connect(RABBITMQ_URL);
        consumerChannel = await consumerConnection.createChannel();
        await consumerChannel.assertExchange(TEST_EXCHANGE, 'topic', {
            durable: true,
        });

        const assertQueue = await consumerChannel.assertQueue('', {
            exclusive: true,
            autoDelete: true,
        });

        queueName = assertQueue.queue;

        await consumerChannel.bindQueue(queueName, TEST_EXCHANGE, 'SubscriptionCanceledTestEvent');
    });

    afterEach(async () => {
        await consumerChannel.purgeQueue(queueName);
    });

    afterAll(async () => {
        await consumerChannel?.deleteExchange(TEST_EXCHANGE);
        await consumerChannel?.close();
        await consumerConnection?.close();
        await sut.disconnect();
    });

    it('should publish a domain event to RabbitMq and deliver it to bound queue', async () => {
        const event = new SubscriptionCanceledTestEvent('sub-999', 'user_request');

        const receivedPromise = new Promise<ConsumeMessage>((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('Timed out waiting for RabbitMQ message')), 5000);

            consumerChannel.consume(
                queueName,
                (msg) => {
                    if(msg){
                        clearTimeout(timeout);
                        consumerChannel.ack(msg);
                        resolve(msg);
                    }
                },
                { noAck: false }
            );
        });
        
        await sut.dispatch([event]);

        const message = await receivedPromise;
        expect(message.fields.routingKey).toBe('SubscriptionCanceledTestEvent');
        expect(message.properties.contentType).toBe('application/json');

        const body = JSON.parse(message.content.toString('utf-8'));
        expect(body).toMatchObject({
            eventName: 'SubscriptionCanceledTestEvent',
            aggregateId: 'sub-999',
            data: {
                subscriptionId: 'sub-999',
                reason: 'user_request'
            }
        });
    });
});
