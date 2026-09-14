import { ControllerPort, HttpRequest, HttpResponse } from '../ports/http.types.port.js';
import { CancelSubscriptionUseCase } from '@core/use-cases/cancel-subscription.use-case.js';

export class CancelSubscriptionUseCaseController implements ControllerPort {

    constructor(private readonly cancelSubscriptionUseCase: CancelSubscriptionUseCase) {}
    
    async handle(request: HttpRequest): Promise<HttpResponse> {
        try {
            const { id } = request.params;

            if(id) throw new Error('Subscription id not found for cancelation.');

            await this.cancelSubscriptionUseCase.execute({ subscriptionId: id});

            return {
                statusCode: 200,
                body: { message: 'Subscription canceled successfully.'} 
            };
        } catch (error: any) {
            return { 
                statusCode: 400,
                body: { err: error.message }
            }; 
        }
    }
}