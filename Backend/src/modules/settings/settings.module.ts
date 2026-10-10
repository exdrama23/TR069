import { container } from "../../core/di/container";
import { SettingsController } from "./settings.controller";
import { SettingsService } from "./settings.service";
import { SettingsRepository } from "./settings.repository";
import { settingsRoutes } from "./settings.routes";

export { SettingsController, SettingsService, SettingsRepository, settingsRoutes };

export function registerSettingsModule(): void {
    container.registerSingleton(SettingsRepository);
}
