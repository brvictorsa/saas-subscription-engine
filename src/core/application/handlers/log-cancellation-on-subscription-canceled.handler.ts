import { EventHandlerPort } from "@core/ports/event-handler.port";
import { SubscriptionCanceledEvent } from "@core/domain/events/subscription-canceled.event";

export class LogCancellationOnSubscriptionCanceledHandler
 implements EventHandlerPort<SubscriptionCanceledEvent> {

    handle(event: SubscriptionCanceledEvent): Promise<void> {
        //In production, this can be delegated to a logger port
        console.log(
            `[AUDIT LOG] Subscription ${event.subscriptionId} was canceled for customer ${event.customerId} at ${event.dateTimeOccurred.toISOString()}.`);

        return Promise.resolve();
    }
 }