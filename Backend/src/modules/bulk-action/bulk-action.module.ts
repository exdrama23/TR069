import { container } from "../../core/di/container";
import { BulkActionController } from "./bulk-action.controller";
import { BulkActionService } from "./bulk-action.service";
import { BulkActionRepository } from "./bulk-action.repository";
import { bulkActionRoutes } from "./bulk-action.routes";
export { BulkActionController, BulkActionService, BulkActionRepository, bulkActionRoutes };
export function registerBulkActionModule(): void {
    container.registerSingleton(BulkActionRepository);
}
