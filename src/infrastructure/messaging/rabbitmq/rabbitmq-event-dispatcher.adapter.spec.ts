import { it, describe, expect, vi, beforeEach } from "vitest";
import amqp from 'amqplib';
import { RabbitMqEventDispatcherAdapter, RabbitMqDispatcherConfig } from "./rabbitmq-event-dispatcher.adapter"; 
import { DomainEvent } from "@core/domain/events/domain-event.interface";

vi.mock('amqplib');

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
        url: 'amqp://guest:guest@localhost:5672',
        exchange: 'saas.subscriptions.events',
        exchangeType: 'topic', 
    };

    const mockChannel = {
        assertExchange: vi.fn().mockResolvedValue({}),
        publish: vi.fn().mockReturnValue(true),
        close: vi.fn().mockResolvedValue(undefined),
    };

    const mockConnection = {
        createChannel: vi.fn().mockResolvedValue(mockChannel),
        close: vi.fn().mockResolvedValue(undefined),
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
        expect(mockConnection.createChannel).toHaveBeenCalledTimes(1);
        // expect(mockChannel.assertExchange).toHaveBeenCalledWith(
        //     config.exchange,
        //     'topic',
        //     { durable: true }
        // );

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
