import { EventHandlerPort } from "@core/ports/event-handler.port";
import { SubscriptionCreatedEvent } from "@core/domain/events/subscription-created.event";
import { NotificationGatewayPort } from "@core/ports/notification-gateway.port";

export class SendWelcomeEmailOnSubscriptionCreatedHandler 
    implements EventHandlerPort<SubscriptionCreatedEvent>{

    constructor(private readonly notificationGateway: NotificationGatewayPort) {}

    async handle(event: SubscriptionCreatedEvent): Promise<void> {
        await this.notificationGateway.sendEmail(
            event.customerId,
            'Welcome to Saas Platform!',
            `Your subscription (${event.subscriptionId}) for plan ${event.planId} is now active` 
        );
    }
}