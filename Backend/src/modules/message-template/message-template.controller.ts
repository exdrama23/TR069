import type { Request, Response } from "express";
import { MessageTemplateService } from "./message-template.service";
import { success, created } from "../../core/utils/response";
import { Auth, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { messageTemplateSchema, updateMessageTemplateSchema } from "./dto/message-template.schema";
import type { MessageTemplateInput, UpdateMessageTemplateInput } from "./dto/message-template.schema";
import { AuthRequest } from "../../core/middleware/types";

export class MessageTemplateController {
    @Auth()
    @RequirePermissions(PERMISSIONS.MESSAGE_TEMPLATE_MANAGE)
    @Validate(messageTemplateSchema, "body")
    static async create(req: Request, res: Response) {
        const data = req.body as MessageTemplateInput;
        const template = await MessageTemplateService.create(data);
        return created(res, template);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.MESSAGE_TEMPLATE_VIEW)
    static async list(req: Request, res: Response) {
        const templates = await MessageTemplateService.list();
        return success(res, templates);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.MESSAGE_TEMPLATE_VIEW)
    static async getById(req: Request, res: Response) {
        const template = await MessageTemplateService.getById(req.params.id as string);
        return success(res, template);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.MESSAGE_TEMPLATE_MANAGE)
    @Validate(updateMessageTemplateSchema, "body")
    static async update(req: Request, res: Response) {
        const id = req.params.id as string;
        const data = req.body as UpdateMessageTemplateInput;
        const template = await MessageTemplateService.update(id, data);
        return success(res, template);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.MESSAGE_TEMPLATE_MANAGE)
    static async delete(req: Request, res: Response) {
        await MessageTemplateService.delete(req.params.id as string, (req as AuthRequest).user?.email || "unknown");
        return success(res, { message: "Template removido com sucesso" });
    }
}
