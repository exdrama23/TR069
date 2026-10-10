import { container } from "../../core/di/container";
import { BackupController } from "./backup.controller";
import { BackupService } from "./backup.service";
import { BackupRepository } from "./backup.repository";
import { backupRoutes } from "./backup.routes";
export { BackupController, BackupService, BackupRepository, backupRoutes };
export function registerBackupModule(): void {
    container.registerSingleton(BackupRepository);
}
