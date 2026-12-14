import express, { Express } from 'express';
import { Server } from 'http';

//Repositories (prisma)
import { prisma } from '@infrastructure/database/prisma/prisma-client';
import { PrismaSubscriptionRepositoryAdapter } from '@infrastructure/database/prisma/repositories/prisma-subscription-repository.adapter';

// Use-cases
import { CreateSubscriptionUseCase } from '@core/use-cases/create-subscription.use-case';
import { CancelSubscriptionUseCase } from '@core/use-cases/cancel-subscription.use-case';

import { InMemoryEventDispatcherFake } from '@core/ports/fakes/in-memory-event-dispatcher.fake';
import { InMemoryNotificationGatewayFake } from '@core/ports/fakes/in-memory-notification-gateway.fake';

// Application services
import { SendWelcomeEmailOnSubscriptionCreatedHandler } from '@core/application/handlers/send-welcome-email-on-subscription-created.handler'; 
import { LogCancellationOnSubscriptionCanceledHandler } from '@core/application/handlers/log-cancellation-on-subscription-canceled.handler'; 

// Domain Events
import { SubscriptionCreatedEvent } from '@core/domain/events/subscription-created.event'; 
import { SubscriptionCanceledEvent } from '@core/domain/events/subscription-canceled.event'; 

// Controllers
import { CreateSubscriptionController } from '@infrastructure/http/controllers/create-subscription.controller';
import { CancelSubscriptionController } from '@infrastructure/http/controllers/cancel-subscription.controller';

// Router creation
import { createSubscriptionRouter } from '@infrastructure/http/routes/subscription.routes';

export interface StartedServer {
    app: Express;
    server: Server;
}

export async function startServer(port: number | string = process.env.PORT ?? 3000): Promise<StartedServer> {
    
    // App
    const app = express();
    app.use(express.json());

    //Conect
    await prisma.connect();

    // 1. Concrete Adapters
    const subscriptionRepository = new PrismaSubscriptionRepositoryAdapter(prisma);
    const eventDispatcher = new InMemoryEventDispatcherFake();
    const notificationGateway = new InMemoryNotificationGatewayFake();
    
    // 2. Handlers register
    const welcomeEmail = new SendWelcomeEmailOnSubscriptionCreatedHandler(notificationGateway);
    const logCancellationHandler = new LogCancellationOnSubscriptionCanceledHandler();
    
    eventDispatcher.register(SubscriptionCreatedEvent.name, welcomeEmail);
    eventDispatcher.register(SubscriptionCanceledEvent.name, logCancellationHandler);
    
    // 3. Use cases
    const createSubscriptionUseCase = new CreateSubscriptionUseCase(subscriptionRepository, eventDispatcher);
    const cancelSubscriptionUseCase = new CancelSubscriptionUseCase(subscriptionRepository, eventDispatcher);
    
    // 4. Controllers
    const createController = new CreateSubscriptionController(createSubscriptionUseCase);
    const cancelController = new CancelSubscriptionController(cancelSubscriptionUseCase);
    
    // 5. Routes
    app.use(createSubscriptionRouter(createController, cancelController));
    
    // Server
    const server = app.listen(port, () => {
        console.log(`Saas Subscription server running on http://localhost:${port}`);
    });

    return { app, server };
}