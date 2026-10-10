import { container } from "../../core/di/container";
import { TemplateController } from "./template.controller";
import { TemplateService } from "./template.service";
import { TemplateRepository } from "./template.repository";
import { templateRoutes } from "./template.routes";

export { TemplateController, TemplateService, TemplateRepository, templateRoutes };

export function registerTemplateModule(): void {
    container.registerSingleton(TemplateRepository);
}
