import amqp, { Channel, ChannelModel } from 'amqplib';
import { DomainEvent } from '@core/domain/events/domain-event.interface';
import { EventDispatcherPort } from '@core/ports/event-dispatcher.port';
import { assertSubscriptionQueues } from '@infrastructure/messaging/rabbitmq/rabbitmq-queues.config';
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

        // Connection and listeners
        console.log('[RabbitMQ] Connecting...');        
        const connection = await amqp.connect(this.config.url);

        console.log('[RabbitMQ] Adding listeners to connection...');
        connection.on('error', (err) => {
            console.log('[RabbitMQ] Connection Error: ', err.message);
            this.connection = null;
            this.channel = null;
        });

        connection.on('close', () => {
            console.warn('[RabbitMQ] Connection closed')
            this.connection = null;
            this.channel = null;
        });

        // Channel and listeners
        console.log('[RabbitMQ] Creating channel...');
        const channel = await connection.createChannel();

        channel.on('error', (err) => {
            console.log('[RabbitMQ] Channel error: ', err.message);
            this.channel = null;
        });

        channel.on('close', () => {
            console.warn('[RabbitMQ] Channel closed');
            this.channel = null;
        });

        // Binding queues with default SUBSCRIPTION_EVENT_QUEUES
        console.log('[RabbitMQ] Binding queues...');
        await assertSubscriptionQueues(
            channel, 
            this.config.exchange,
            this.config.exchangeType ?? 'topic',             
        );

        // Setting up
        this.connection = connection;
        this.channel = channel;

        console.log(
            `[RabbitMQ] Connected to ${this.config.url} | Exchange "${this.config.exchange}" (${this.exchangeType}) ready`
        );
    }

    public async dispatch(events: DomainEvent[]): Promise<void> {
        if(events.length === 0){
            return;
        }

        await this.connect();

        if(!this.channel){
            throw new Error('RabbitMQ channel is not initialized.');
        }

        // Ensure the exchange exists on active channel before publishing 
        await this.channel.assertExchange(this.config.exchange, this.exchangeType, {
            durable: true,
        });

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
            console.log(`'[RabbitMQ] Publishing on exchange "${this.config.exchange}" with routing key "${routingKey}"`);

            this.channel.publish(this.config.exchange, routingKey, payload, {
                persistent: true,
                contentType: 'application/json',
                timestamp: Math.floor(Date.now() / 1000),
            });
        }
    }
    
    public async disconnect(): Promise<void> {
        try {
            await this.channel?.close();
        } finally {
            this.channel = null;
        }

        try {            
            await this.connection?.close();
        } finally {
            this.connection = null;
        }
    }
}