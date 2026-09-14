import { Request, Response } from 'express';
import { CancelSubscriptionUseCase } from '@core/use-cases/cancel-subscription.use-case.js';

export class CancelSubscriptionUseCaseController {

    constructor(private readonly cancelSubscriptionUseCase: CancelSubscriptionUseCase) {};

    async handle(req: Request, res: Response): Promise<Response> {
        try {
            const { id } = req.params;

            if(id) throw new Error('Subscription id not found for cancelation.');

            await this.cancelSubscriptionUseCase.execute({ subscriptionId: id});

            return res.status(200).json({ message: 'Subscription canceled successfully.'});
        } catch (error: any) {
           return res.status(400).json({ err: error.message }); 
        }
    }
}