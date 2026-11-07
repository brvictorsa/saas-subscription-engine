import { NotificationGatewayPort } from "@core/ports/notification-gateway.port";

export interface SendEmail {
    to: string,
    subject: string,
    body: string
}

export class InMemoryNotificationGatewayFake implements NotificationGatewayPort {
    public sentEmails: SendEmail[] = [];
    
    async sendEmail(to: string, subject: string, body: string): Promise<void> {
        this.sentEmails.push({ to, subject, body });

        return Promise.resolve();
    }
}