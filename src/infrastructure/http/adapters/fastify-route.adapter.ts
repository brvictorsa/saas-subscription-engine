import { FastifyRequest, FastifyReply } from "fastify";
import { ControllerPort, HttpRequest } from "../ports/http.types.port.js";

export const adaptFastifyRoute = (controller: ControllerPort) => {
    return async (req: FastifyRequest, reply: FastifyReply): Promise<void> => {
        const httpRequest: HttpRequest = {
            body: req.body,
            params: req.params,
            query: req.query,
            headers: req.headers as Record<string, string | undefined>
        };

        const httpResponse = await controller.handle(httpRequest);
        reply.code(httpResponse.statusCode).send(httpResponse.body);
    }
}