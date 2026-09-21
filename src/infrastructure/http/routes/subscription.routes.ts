// Using 'express' adapter as router 
import { Router } from 'express';
import { ControllerPort } from '../ports/http.types.port.js';
import { adaptExpressRoute } from '../adapters/express-route.adapter.js';

export function createSubscriptionRouter(
    createController: ControllerPort,
    cancelController: ControllerPort
) {
    const router = Router();

    router.post('/subscriptions', adaptExpressRoute(createController));
    router.patch('/subscriptions/:id/cancel', adaptExpressRoute(cancelController));

    return router;
}