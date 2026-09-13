import { NotificationGatewayPort } from "@core/ports/notification-gateway.port.js";

export interface SendEmail {
    to: string,
    subject: string,
    body: string
}

export class InMemoryGatewayNotificationFake implements NotificationGatewayPort {
    public sentEmais: SendEmail[] = [];
    
    sendEmail(to: string, subject: string, body: string): Promise<void> {
        this.sentEmais.push({ to, subject, body });

        return Promise.resolve();
    }
}