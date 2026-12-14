import { container } from "../../core/di/container";
import { GenieNbiAdapter, type DeviceLogEntry } from "../../integrations/genieacs/genie-nbi.adapter";
import AuditLog from "../audit/audit.model";
import { ValidationError, NotFoundError } from "../../core/utils/errorClasses";
import { taskSchedulerQueue } from "../bulk-action/queues/scheduler.queue";
import { cpeCwmpQueue } from "./queues/cpe-cwmp.queue";

export class CpeDeviceService {
    static async reboot(
        deviceId: string,
        userEmail: string,
    ): Promise<{
        message: string;
        jobId: string;
        status: string;
    }> {
        if (!deviceId) throw new ValidationError("ID do dispositivo é obrigatório");

        const genieAdapter = container.resolve(GenieNbiAdapter);
        const summary = await genieAdapter.getDeviceSummary(deviceId);
        if (!summary) throw new NotFoundError("Dispositivo");

        const serial = summary.DeviceID?.SerialNumber || deviceId;
        const job = await cpeCwmpQueue.add(`reboot_${deviceId}`, {
            action: "reboot",
            deviceId,
            serialNumber: serial,
            userEmail: userEmail || "admin",
        });

        return {
            message: `Comando de reboot enfileirado para ${serial}`,
            jobId: job.id ?? "",
            status: "queued",
        };
    }

    static async sync(
        deviceId: string,
        userEmail: string,
    ): Promise<{
        message: string;
        jobId: string;
        status: string;
    }> {
        if (!deviceId) throw new ValidationError("ID do dispositivo é obrigatório");

        const genieAdapter = container.resolve(GenieNbiAdapter);
        const summary = await genieAdapter.getDeviceSummary(deviceId);
        if (!summary) throw new NotFoundError("Dispositivo");

        const serial = summary.DeviceID?.SerialNumber || deviceId;
        const job = await cpeCwmpQueue.add(`sync_${deviceId}`, {
            action: "sync",
            deviceId,
            serialNumber: serial,
            userEmail: userEmail || "admin",
        });

        return {
            message: `Tarefa de sincronização enfileirada para ${serial}`,
            jobId: job.id ?? "",
            status: "queued",
        };
    }

    static async scheduleTask(params: {
        deviceId: string;
        action: string;
        time: string;
        userEmail: string;
    }): Promise<{ message: string; jobId: string }> {
        const { deviceId, action, time, userEmail } = params;
        const genieAdapter = container.resolve(GenieNbiAdapter);
        const summary = await genieAdapter.getDeviceSummary(deviceId);
        if (!summary) throw new NotFoundError("Dispositivo");
        const serial = summary.DeviceID?.SerialNumber || deviceId;
        const delay = new Date(time).getTime() - Date.now();

        const job = await taskSchedulerQueue.add(
            `scheduled_${action}_${deviceId}`,
            { deviceId, action, timestamp: time },
            { delay: Math.max(0, delay) },
        );

        await AuditLog.create({
            deviceId,
            serialNumber: serial,
            action: `Schedule ${action}`,
            details: `Agendado para: ${new Date(time).toISOString()} (Job: ${job.id})`,
            user: userEmail || "admin",
            status: "Sucesso",
            timestamp: new Date(),
        });

        return { message: "Tarefa agendada com sucesso", jobId: job.id ?? "" };
    }

    static async getLogs(deviceId: string): Promise<DeviceLogEntry[]> {
        if (!deviceId) throw new ValidationError("ID do dispositivo é obrigatório");
        const genieAdapter = container.resolve(GenieNbiAdapter);
        return genieAdapter.getDeviceLogs(deviceId);
    }
}
