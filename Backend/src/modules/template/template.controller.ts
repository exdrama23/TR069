import type { Request, Response } from "express";
import { TemplateService } from "./template.service";
import { templateConfigQueue } from "./queues/template.queue";
import AuditLog from "../audit/audit.model";
import { success, created } from "../../core/utils/response";
import { Auth, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { NotFoundError } from "../../core/utils/errorClasses";
import { createTemplateSchema, updateTemplateSchema, applyTemplateSchema } from "./dto/template.schema";
import type { CreateTemplateInput, UpdateTemplateInput, ApplyTemplateInput } from "./dto/template.schema";
import { AuthRequest } from "../../core/middleware/types";

export class TemplateController {
    @Auth()
    @RequirePermissions(PERMISSIONS.TEMPLATE_MANAGE)
    @Validate(createTemplateSchema, "body")
    static async create(req: Request, res: Response) {
        const data = req.body as CreateTemplateInput;
        const template = await TemplateService.createTemplate({
            ...data,
            createdBy: (req as AuthRequest).user?.email || "admin",
        } as CreateTemplateInput & { createdBy: string });
        return created(res, template);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.TEMPLATE_MANAGE)
    @Validate(updateTemplateSchema, "body")
    static async update(req: Request, res: Response) {
        const id = req.params.id as string;
        const data = req.body as UpdateTemplateInput;
        const template = await TemplateService.updateTemplate(id, data);
        if (!template) throw new NotFoundError("Template");
        return success(res, template);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.TEMPLATE_MANAGE)
    static async delete(req: Request, res: Response) {
        const id = req.params.id as string;
        const template = await TemplateService.deleteTemplate(id);
        if (!template) throw new NotFoundError("Template");

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "TEMPLATE",
            action: "Template Deleted",
            details: `Template "${template.name}" removido.`,
            user: (req as AuthRequest).user?.email || "unknown",
            timestamp: new Date(),
        });

        return success(res, { message: "Template removido com sucesso" });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.TEMPLATE_VIEW)
    static async list(req: Request, res: Response) {
        const templates = await TemplateService.listTemplates();
        return success(res, templates);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.TEMPLATE_MANAGE)
    @Validate(applyTemplateSchema, "body")
    static async applyBulk(req: Request, res: Response) {
        const { templateId, deviceIds, variables } = req.body as ApplyTemplateInput;

        await TemplateService.buildConfig(templateId, variables);

        const jobs = deviceIds.map(deviceId => ({
            name: "apply-template",
            data: { deviceId, templateId, dynamicVariables: variables },
            opts: {
                jobId: `tpl-${templateId}-${deviceId}-${Date.now()}`,
                removeOnComplete: true,
            },
        }));

        await templateConfigQueue.addBulk(jobs);

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "BULK-TPL",
            action: "Bulk Template Application Started",
            details: `Aplicação do template ${templateId} iniciada para ${deviceIds.length} dispositivos.`,
            user: (req as AuthRequest).user?.email || "unknown",
            timestamp: new Date(),
        });

        return success(res, { message: "Processamento em massa enfileirado", count: deviceIds.length });
    }
}
