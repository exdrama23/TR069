import type { Request, Response } from "express";
import { MessageTemplateService } from "./message-template.service";
import { success, created } from "../../core/utils/response";
import { Auth, Validate } from "../../core/middleware/routeConfig";
import { messageTemplateSchema, updateMessageTemplateSchema } from "./dto/message-template.schema";
import type { MessageTemplateInput, UpdateMessageTemplateInput } from "./dto/message-template.schema";
import { AuthRequest } from "../../core/middleware/types";

export class MessageTemplateController {
    @Auth()
    @Validate(messageTemplateSchema, "body")
    static async create(req: Request, res: Response) {
        const data = req.body as MessageTemplateInput;
        const template = await MessageTemplateService.create(data);
        return created(res, template);
    }

    @Auth()
    static async list(req: Request, res: Response) {
        const templates = await MessageTemplateService.list();
        return success(res, templates);
    }

    @Auth()
    static async getById(req: Request, res: Response) {
        const template = await MessageTemplateService.getById(req.params.id as string);
        return success(res, template);
    }

    @Auth()
    @Validate(updateMessageTemplateSchema, "body")
    static async update(req: Request, res: Response) {
        const id = req.params.id as string;
        const data = req.body as UpdateMessageTemplateInput;
        const template = await MessageTemplateService.update(id, data);
        return success(res, template);
    }

    @Auth()
    static async delete(req: Request, res: Response) {
        await MessageTemplateService.delete(req.params.id as string, (req as AuthRequest).user?.email || "unknown");
        return success(res, { message: "Template removido com sucesso" });
    }
}
