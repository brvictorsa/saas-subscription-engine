import { EventHandlerPort } from "@core/ports/event-handler.port.js";
import { SubscriptionCanceledEvent } from "@core/domain/events/subscription-canceled.event.js";

export class LogCancellationOnSubscriptionCanceledHandler
 implements EventHandlerPort<SubscriptionCanceledEvent> {

    handle(event: SubscriptionCanceledEvent): Promise<void> {
        //In production, this can be delegated to a logger port
        console.log(
            `[AUDIT LOG] Subscription ${event.subscriptionId} was canceled for customer ${event.customerId} at ${event.dateTimeOccurred.toISOString()}.`);

        return Promise.resolve();
    }
 }