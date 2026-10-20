// Using 'express' adapter as router 
import { Router } from 'express';
import { ControllerPort } from '@infrastructure/http/ports/http.types.port';
import { adaptExpressRoute } from '@infrastructure/http/adapters/express-route.adapter';

export function createSubscriptionRouter(
    createController: ControllerPort,
    cancelController: ControllerPort
) {
    const router = Router();

    router.post('/subscriptions', adaptExpressRoute(createController));
    router.patch('/subscriptions/:id/cancel', adaptExpressRoute(cancelController));

    return router;
}