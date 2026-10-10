import { MessageTemplateRepository } from "./message-template.repository";
import AuditLog from "../audit/audit.model";
import { NotFoundError } from "../../core/utils/errorClasses";
import type { IMessageTemplate } from "./message-template.model";
import type { MessageTemplateInput, UpdateMessageTemplateInput } from "./dto/message-template.schema";

const messageTemplateRepo = new MessageTemplateRepository();

export class MessageTemplateService {
    static async list(): Promise<IMessageTemplate[]> {
        return messageTemplateRepo.find();
    }

    static async getById(id: string): Promise<IMessageTemplate> {
        const template = await messageTemplateRepo.findById(id);
        if (!template) throw new NotFoundError("Template");
        return template;
    }

    static async create(data: MessageTemplateInput): Promise<IMessageTemplate> {
        return messageTemplateRepo.create(data as Partial<IMessageTemplate>);
    }

    static async update(id: string, data: UpdateMessageTemplateInput): Promise<IMessageTemplate> {
        const template = await messageTemplateRepo.updateById(id, data as Partial<IMessageTemplate>);
        if (!template) throw new NotFoundError("Template");
        return template;
    }

    static async delete(id: string, deletedBy: string): Promise<void> {
        const template = await messageTemplateRepo.deleteById(id);
        if (!template) throw new NotFoundError("Template");

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "MSG-TPL",
            action: "Message Template Deleted",
            details: `Template de mensagem "${template.name}" removido.`,
            user: deletedBy,
            timestamp: new Date(),
        });
    }
}
