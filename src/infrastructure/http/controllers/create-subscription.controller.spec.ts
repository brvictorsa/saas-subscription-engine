import { describe, it, expect, beforeEach, vi } from "vitest";
import { CreateSubscriptionController } from '@infrastructure/http/controllers/create-subscription.controller';
import { CreateSubscriptionUseCase, CreateSubscriptionInputDto } from "@core/use-cases/create-subscription.use-case";
import { HttpRequest } from '@infrastructure/http/ports/http.types.port';

describe('CreateSubscriptionController Unit Tests', () => {
    let createSubscriptionUseCaseMock: CreateSubscriptionUseCase;
    let sut: CreateSubscriptionController;
    
    beforeEach(() => {
        // Mock of execute method
        createSubscriptionUseCaseMock = { 
            execute: vi.fn() 
        } as unknown as CreateSubscriptionUseCase;

        sut = new CreateSubscriptionController(createSubscriptionUseCaseMock);
    });

    it('should return 201 status code when subscription is created successfully', async () => {
        const bodyParams: CreateSubscriptionInputDto = {
            id: 'sub-123',
            customerId: 'cust-456',
            planId: 'plan-789',
            nextBillingDate: new Date('2026-10-01T00:00:00.000Z')
        };

        const httpRequest: HttpRequest = {
            body: bodyParams 
        };

        const httpResponse = await sut.handle(httpRequest);

        expect(httpResponse.statusCode).toBe(201);
        expect(httpResponse.body).toBeUndefined();
        expect(createSubscriptionUseCaseMock.execute).toHaveBeenCalledWith(bodyParams);
    });

    it('should return 400 status code and error message when use case throws an error', async () => {
        vi.spyOn(createSubscriptionUseCaseMock, 'execute').mockRejectedValueOnce(
            new Error("Invalid customer ID.")
        );

        const bodyParams: CreateSubscriptionInputDto = {
            id: 'sub-123',
            customerId: 'invalid-id',
            planId: 'plan-789',
            nextBillingDate: new Date('2026-10-01T00:00:00.000Z')
        };

        const httpRequest: HttpRequest = {
            body: bodyParams
        };

        const httpResponse = await sut.handle(httpRequest);

        expect(httpResponse.statusCode).toBe(400);
        expect(httpResponse.body).toEqual({
            error: 'Invalid customer ID.'
        });
    });

    it('should convert string nextBillingDate into a valid Date object', async () => {
        const executeSpy = vi.spyOn(createSubscriptionUseCaseMock, 'execute');

        const httpRequest: HttpRequest = {
            body: {
                id: 'sub-123',
                customerId: 'cust-456',
                planId: 'plan-789',
                nextBillingDate: '2026-10-01T00:00:00.000Z',
            },
        };

        await sut.handle(httpRequest);

        expect(executeSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                nextBillingDate: new Date('2026-10-01T00:00:00.000Z')
            })
        );
    });
});

