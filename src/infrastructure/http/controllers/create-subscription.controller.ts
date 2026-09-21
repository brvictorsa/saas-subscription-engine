import { ControllerPort, HttpRequest, HttpResponse } from '../ports/http.types.port.js';
import { CreateSubscriptionUseCase } from '@core/use-cases/create-subscription.use-case.js';

export class CreateSubscriptionController implements ControllerPort {
    
    constructor(private readonly createSubscriptionUseCase: CreateSubscriptionUseCase) {}
    
    async handle(request: HttpRequest): Promise<HttpResponse> {
        try {
            const { id, customerId, planId, nextBillingDate } = request.body;
            
            await this.createSubscriptionUseCase.execute({
                id,
                customerId,
                planId,
                nextBillingDate: new Date(nextBillingDate)
            });

            return { statusCode: 201 };

        } catch (error: any) {
            return {
                statusCode: 400,
                body: { error: error.message }   
            };
        }
    }
}