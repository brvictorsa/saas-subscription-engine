import 'dotenv/config';
import amqp from 'amqplib';
import { it, describe, expect, vi, beforeEach } from "vitest";
import { RabbitMqEventDispatcherAdapter, RabbitMqDispatcherConfig } from '@infrastructure/messaging/rabbitmq/rabbitmq-event-dispatcher.adapter';
import { DomainEvent } from "@core/domain/events/domain-event.interface";
import { assertSubscriptionQueues } from '@infrastructure/messaging/rabbitmq/rabbitmq-queues.config';

vi.mock('amqplib');
vi.mock('@infrastructure/messaging/rabbitmq/rabbitmq-queues.config', () => ({
  assertSubscriptionQueues: vi.fn().mockResolvedValue(undefined),
}));

class DummySubscriptionCreatedEvent implements DomainEvent {
    public readonly dateTimeOccurred: Date;

    constructor(
        public readonly subscriptionId: string,
        public readonly customerId: string,
    ) {
        this.dateTimeOccurred = new Date('2026-12-15T10:00:00.000Z');
    }

    getAggregateId(): string {
        return this.subscriptionId;
    }    
}

describe('RabbitMqEventDispatcher Unit Tests', () => {
    const config: RabbitMqDispatcherConfig = {
        url: process.env.RABBITMQ_TEST_URL ?? 'amqp://guest:guest@localhost:5672/saas_subscription_dev',
        exchange: 'saas.subscriptions.events',
        exchangeType: 'topic', 
    };

    const mockChannel = {
        assertExchange: vi.fn().mockResolvedValue({}),
        on: vi.fn(),
        publish: vi.fn().mockReturnValue(true),
        close: vi.fn().mockResolvedValue(undefined),
    };

    const mockConnection = {
        createChannel: vi.fn().mockResolvedValue(mockChannel),
        close: vi.fn().mockResolvedValue(undefined),
        on: vi.fn(),
    }

    let sut: RabbitMqEventDispatcherAdapter;

    beforeEach(() => {
        vi.clearAllMocks();

        vi.mocked(amqp.connect).mockResolvedValue(
            mockConnection as unknown as Awaited<ReturnType<typeof amqp.connect>>
        );
        sut = new RabbitMqEventDispatcherAdapter(config);
    });

    it('should connect, assert durable exchange, and publish event payload', async () => {
        const event = new DummySubscriptionCreatedEvent('sub-1', 'cust-1');

        await sut.dispatch([event]);

        expect(amqp.connect).toHaveBeenCalledTimes(1);
        expect(amqp.connect).toHaveBeenCalledWith(config.url);

        expect(mockConnection.on).toHaveBeenCalledWith('error', expect.any(Function));
        expect(mockConnection.on).toHaveBeenCalledWith('close', expect.any(Function));

        expect(mockConnection.createChannel).toHaveBeenCalledTimes(1);
        expect(mockChannel.on).toHaveBeenCalledWith('error', expect.any(Function));
        expect(mockChannel.on).toHaveBeenCalledWith('close', expect.any(Function));

        expect(assertSubscriptionQueues).toHaveBeenCalledTimes(1);
        expect(assertSubscriptionQueues).toHaveBeenCalledWith(
            mockChannel,
            config.exchange,
            'topic'
        );

        expect(mockChannel.assertExchange).toHaveBeenCalledWith(
            config.exchange,
            'topic',
            { durable: true }
        );

        expect(mockChannel.publish).toHaveBeenCalledTimes(1);

        const [exchange, routingKey, contentBuffer, options] = 
            mockChannel.publish.mock.calls[0];

        expect(exchange).toBe(config.exchange);
        expect(routingKey).toBe('DummySubscriptionCreatedEvent');
        expect(Buffer.isBuffer(contentBuffer)).toBeTruthy();

        const parsedPayload = JSON.parse(contentBuffer.toString('utf-8'));
        expect(parsedPayload).toMatchObject({
            eventName: 'DummySubscriptionCreatedEvent',
            aggregateId: 'sub-1',
            data: {
                subscriptionId: 'sub-1',
                customerId: 'cust-1',
            },
        });
        
        expect(options).toMatchObject({
            persistent: true,
            contentType: 'application/json',
        });
    });

    it('hould not connect or publish when events array is empty', async () => {
        await sut.dispatch([]);

        expect(amqp.connect).not.toHaveBeenCalled();
        expect(mockChannel.publish).not.toHaveBeenCalled();
    });

    it('should reuse existing connection and channel across multiple dispatches', async () => {
        const event1 = new DummySubscriptionCreatedEvent('sub-1', 'cust-1');
        const event2 = new DummySubscriptionCreatedEvent('sub-2', 'cust-2');

        await sut.dispatch([event1]);
        await sut.dispatch([event2]);

        expect(amqp.connect).toHaveBeenCalledTimes(1);
        expect(mockChannel.publish).toHaveBeenCalledTimes(2);
    });

    it('should close channel and connection on disconnect', async () => {
        await sut.connect();
        await sut.disconnect();

        expect(mockChannel.close).toHaveBeenCalledTimes(1);
        expect(mockConnection.close).toHaveBeenCalledTimes(1);
    });
});
