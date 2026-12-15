import amqp, { Channel, ChannelModel } from 'amqplib';
import { DomainEvent } from '@core/domain/events/domain-event.interface';
import { EventDispatcherPort } from '@core/ports/event-dispatcher.port';

export interface RabbitMqDispatcherConfig {
    url: string;
    exchange: string;
    exchangeType?: 'topic' | 'direct' | 'fanout';
}

export class RabbitMqEventDispatcherAdapter implements EventDispatcherPort {
    private connection: ChannelModel | null = null;
    private channel: Channel | null = null;
    private readonly exchangeType: 'topic' | 'direct' | 'fanout';

    constructor(private readonly config: RabbitMqDispatcherConfig){
        this.exchangeType = config.exchangeType ?? 'topic';
    }

    public async connect(): Promise<void> {
        if(this.channel) {
            return; 
        }

        const connection = await amqp.connect(this.config.url);
        const channel = await connection.createChannel();

        this.connection = connection;
        this.channel = channel;
    }

    public async dispatch(events: DomainEvent[]): Promise<void> {
        if(events.length === 0){
            return;
        }

        await this.connect();

        if(!this.channel){
            throw new Error('RabbitMQ channel is not initialized.');
        }

        for(const event of events){
            // Event name as routing key
            const eventName = event.constructor.name;
            const routingKey = eventName;

            // Payload creation    
            const payload = Buffer.from(
                JSON.stringify({
                    eventName,
                    aggregateId: event.getAggregateId(),
                    occurredAt: event.dateTimeOccurred,
                    data: event
                })
            );

            // Publish on queue
            this.channel.publish(this.config.exchange, routingKey, payload, {
                persistent: true,
                contentType: 'application/json',
                timestamp: Math.floor(Date.now() / 1000),
            });
        }
    }
    
    public async disconnect(): Promise<void> {
        await this.channel?.close();
        await this.connection?.close();

        this.channel = null;
        this.connection = null;
    }
}