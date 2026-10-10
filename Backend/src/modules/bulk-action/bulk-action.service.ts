import { BulkActionRepository } from "./bulk-action.repository";
import AuditLog from "../audit/audit.model";
import { ValidationError } from "../../core/utils/errorClasses";
import type { IBulkAction } from "./bulk-action.model";

const bulkActionRepo = new BulkActionRepository();

export class BulkActionService {
    static async list(): Promise<IBulkAction[]> {
        return bulkActionRepo.find();
    }

    static async create(
        data: {
            name: string;
            description?: string;
            type: string;
            devicesCount?: number;
            start?: string;
            end?: string;
            payload?: string;
            deviceIds?: string[];
        },
        createdBy: string,
    ): Promise<IBulkAction> {
        if (!data.name || !data.type) throw new ValidationError("Nome e tipo da ação são obrigatórios");

        const action = await bulkActionRepo.create({
            name: data.name,
            description: data.description,
            type: data.type,
            devicesCount: data.devicesCount || 0,
            start: data.start || "",
            end: data.end || "",
            payload: data.payload || "",
            status: "Programado",
            deviceIds: data.deviceIds || [],
        });

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "BULK",
            action: "Create Bulk Action",
            details: `Ação em massa "${data.name}" agendada para ${data.devicesCount || 0} dispositivos.`,
            user: createdBy,
            timestamp: new Date(),
        });

        return action;
    }

    static async delete(id: string): Promise<void> {
        await bulkActionRepo.deleteById(id);
    }
}
