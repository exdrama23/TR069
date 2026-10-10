import { container } from "../../core/di/container";
import { AuditController } from "./audit.controller";
import { AuditService } from "./audit.service";
import { AuditRepository } from "./audit.repository";
import { auditRoutes } from "./audit.routes";
export { AuditController, AuditService, AuditRepository, auditRoutes };
export function registerAuditModule(): void {
    container.registerSingleton(AuditRepository);
}
