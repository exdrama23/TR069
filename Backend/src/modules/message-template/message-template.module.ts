import { container } from "../../core/di/container";
import { MessageTemplateController } from "./message-template.controller";
import { MessageTemplateService } from "./message-template.service";
import { MessageTemplateRepository } from "./message-template.repository";
import { messageTemplateRoutes } from "./message-template.routes";
export { MessageTemplateController, MessageTemplateService, MessageTemplateRepository, messageTemplateRoutes };
export function registerMessageTemplateModule(): void {
    container.registerSingleton(MessageTemplateRepository);
}
