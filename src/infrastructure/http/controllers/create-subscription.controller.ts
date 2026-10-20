import { ControllerPort, HttpRequest, HttpResponse } from '@infrastructure/http/ports/http.types.port';
import { CreateSubscriptionUseCase } from '@core/use-cases/create-subscription.use-case';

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