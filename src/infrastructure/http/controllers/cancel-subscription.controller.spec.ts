import { describe, expect, it, beforeEach, vi } from 'vitest';
import { CancelSubscriptionUseCase } from '@core/use-cases/cancel-subscription.use-case';
import { CancelSubscriptionController } from '@infrastructure/http/controllers/cancel-subscription.controller';
import { HttpRequest } from '@infrastructure/http/ports/http.types.port';

describe('CancelSubscriptionController Unit Test', () => {
    let cancelSubscriptionUseCaseMock: CancelSubscriptionUseCase;
    let sut: CancelSubscriptionController;

    beforeEach(() => {
        cancelSubscriptionUseCaseMock = {
            execute: vi.fn()
        } as unknown as CancelSubscriptionUseCase;
        
        sut = new CancelSubscriptionController(cancelSubscriptionUseCaseMock);
    });

    it('should return 200 status code and success message when subscription is canceled', async () => {
        const httpRequest: HttpRequest = {
            params: { id: 'sub-123' }
        };

        const httpResponse = await sut.handle(httpRequest);

        expect(httpResponse.statusCode).toBe(200);
        expect(httpResponse.body).toEqual({
            message: 'Subscription canceled successfully.',
        });
        expect(cancelSubscriptionUseCaseMock.execute).toHaveBeenCalledWith({
            subscriptionId: 'sub-123',
        });
    });

    it('hould return 400 status code and error message when use case throws an error', async () => {
        vi.spyOn(cancelSubscriptionUseCaseMock, 'execute').mockRejectedValueOnce(
            new Error('Subscription not found.')
        );

        const httpRequest: HttpRequest = {
            params: { id: 'invalid-id' },
        }

        const httpResponse = await sut.handle(httpRequest);

        expect(httpResponse.statusCode).toBe(400);
        expect(httpResponse.body).toEqual({
            error: 'Subscription not found.'
        });
    });
});