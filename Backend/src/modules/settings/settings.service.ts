import { SettingsRepository } from "./settings.repository";
import AuditLog from "../audit/audit.model";
import type { ISettings } from "./settings.model";
import type { UpdateSettingsInput } from "./dto/settings.schema";

const settingsRepo = new SettingsRepository();

export class SettingsService {
    static async get(): Promise<ISettings> {
        let settings = await settingsRepo.findSingleton();
        if (!settings) {
            settings = await settingsRepo.create({});
        }
        return settings;
    }

    static async update(data: UpdateSettingsInput, updatedBy: string): Promise<ISettings> {
        let settings = await settingsRepo.findSingleton();
        if (!settings) {
            settings = await settingsRepo.create(data as Partial<ISettings>);
        } else {
            settings = await settingsRepo.updateOne({}, data as Partial<ISettings>);
        }

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "SETTING",
            action: "Update System Settings",
            details: "Configurações globais atualizadas.",
            user: updatedBy,
            timestamp: new Date(),
        });

        return settings!;
    }

    static async remove(removedBy: string): Promise<void> {
        await settingsRepo.deleteOne({});

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "SETTING",
            action: "Delete System Settings",
            details: "Configurações globais removidas.",
            user: removedBy,
            timestamp: new Date(),
        });
    }
}
