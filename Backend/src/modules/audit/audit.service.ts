import AuditLog from "./audit.model";
import logger from "../../core/logger/logger";
import { NotFoundError } from "../../core/utils/errorClasses";

interface AuditLogEntry {
    _id: unknown;
    deviceId: string;
    serialNumber: string;
    action: string;
    details: string;
    user: string;
    status: string;
    timestamp: Date;
}

export class AuditService {
    static async getAll(): Promise<AuditLogEntry[]> {
        const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(50);
        return logs.map(log => log.toObject()) as AuditLogEntry[];
    }

    static async getByDevice(deviceId: string): Promise<AuditLogEntry[]> {
        if (!deviceId) throw new NotFoundError("Device ID");
        const logs = await AuditLog.find({
            $or: [{ deviceId }, { serialNumber: deviceId }],
        })
            .sort({ timestamp: -1 })
            .limit(20);
        return logs.map(log => log.toObject()) as AuditLogEntry[];
    }
}
