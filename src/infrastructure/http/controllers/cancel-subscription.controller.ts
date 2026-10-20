import { ControllerPort, HttpRequest, HttpResponse } from '@infrastructure/http/ports/http.types.port';
import { CancelSubscriptionUseCase } from '@core/use-cases/cancel-subscription.use-case';

export class CancelSubscriptionController implements ControllerPort {

    constructor(private readonly cancelSubscriptionUseCase: CancelSubscriptionUseCase) {}
    
    async handle(request: HttpRequest): Promise<HttpResponse> {
        try {
            const { id } = request.params;

            if(!id) throw new Error('Subscription id not found for cancelation.');

            await this.cancelSubscriptionUseCase.execute({ subscriptionId: id });

            return {
                statusCode: 200,
                body: { message: 'Subscription canceled successfully.'} 
            };
        } catch (error: any) {
            return { 
                statusCode: 400,
                body: { error: error.message }
            }; 
        }
    }
}