import { Request, Response } from 'express';
import { CreateSubscriptionUseCase } from '@core/use-cases/create-subscription.use-case.js';

export class CreateSubscriptionController {
    
    constructor(private readonly createSubscriptionUseCase: CreateSubscriptionUseCase) {}

    async handle(req: Request, res: Response): Promise<Response> {
        try {
            const { id, customerId, planId, nextBillingDate } = req.body;
            
            await this.createSubscriptionUseCase.execute({
                id,
                customerId,
                planId,
                nextBillingDate: new Date(nextBillingDate)
            });

            return res.status(201).send();

        } catch (error: any) {
            return res.status(400).json({ err: error.message });
        }
    }
}