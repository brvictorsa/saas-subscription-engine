import { Request, Response } from "express";
import { ControllerPort, HttpRequest } from '@infrastructure/http/ports/http.types.port';

export const adaptExpressRoute = (controller: ControllerPort) => {
    return async(req: Request, res: Response): Promise<void> => {
        const httpRequest: HttpRequest = {
            body: req.body,
            params: req.params,
            query: req.query,
            headers: req.headers as Record<string, string | undefined>,
        }; 

        const httpResponse = await controller.handle(httpRequest);

        if(httpResponse.body !== undefined){
            res.status(httpResponse.statusCode).json(httpResponse.body);
        } else {
            res.status(httpResponse.statusCode).send();
        }
    }
}