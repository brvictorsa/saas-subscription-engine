export interface NotificationGatewayPort {
    sendEmail(to: string, subject: string, body: string): Promise<void>;
}