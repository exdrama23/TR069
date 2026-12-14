import { container } from "../../../core/di/container";
import { GenieNbiAdapter, type GenieTaskResult } from "../../../integrations/genieacs/genie-nbi.adapter";
import logger from "../../../core/logger/logger";
import AuditLog from "../../audit/audit.model";

export type CpeCwmpJobData =
    | {
          action: "reboot";
          deviceId: string;
          serialNumber: string;
          userEmail: string;
      }
    | {
          action: "sync";
          deviceId: string;
          serialNumber: string;
          userEmail: string;
      }
    | {
          action: "ping";
          deviceId: string;
          serialNumber: string;
          userEmail: string;
          host: string;
          params: [string, unknown, string][];
      }
    | {
          action: "traceroute";
          deviceId: string;
          serialNumber: string;
          userEmail: string;
          host: string;
          params: [string, unknown, string][];
      };

export interface CpeCwmpJobLike {
    id?: string;
    data: CpeCwmpJobData;
}

export interface CpeCwmpProcessorDeps {
    genieAdapter?: Pick<GenieNbiAdapter, "createTask" | "setMultipleParameters">;
    createAuditLog?: (entry: Record<string, unknown>) => Promise<unknown>;
}

function resolveAuditAction(data: CpeCwmpJobData): { action: string; detailsPrefix: string } {
    switch (data.action) {
        case "reboot":
            return { action: "Reboot Device", detailsPrefix: "Comando enviado" };
        case "sync":
            return { action: "Sync Device", detailsPrefix: "Sincronização solicitada" };
        case "ping":
            return { action: "Ping Diagnostic", detailsPrefix: `Ping para: ${data.host}` };
        case "traceroute":
            return { action: "Traceroute Diagnostic", detailsPrefix: `Traceroute para: ${data.host}` };
    }
}

export async function processCpeCwmpJob(
    job: CpeCwmpJobLike,
    deps: CpeCwmpProcessorDeps = {},
): Promise<{ status: string; action: CpeCwmpJobData["action"]; detail: string }> {
    const data = job.data;
    const genieAdapter = deps.genieAdapter ?? container.resolve(GenieNbiAdapter);
    const createAuditLog = deps.createAuditLog ?? AuditLog.create.bind(AuditLog);
    const auditMeta = resolveAuditAction(data);

    try {
        let result: GenieTaskResult;

        switch (data.action) {
            case "reboot":
                result = await genieAdapter.createTask(data.deviceId, { name: "reboot" });
                break;
            case "sync":
                result = await genieAdapter.createTask(data.deviceId, { name: "refreshObject", objectName: "" });
                break;
            case "ping":
            case "traceroute":
                result = await genieAdapter.setMultipleParameters(data.deviceId, data.params);
                break;
        }

        await createAuditLog({
            deviceId: data.deviceId,
            serialNumber: data.serialNumber,
            action: auditMeta.action,
            details: `${auditMeta.detailsPrefix} (${result.detail})`,
            user: data.userEmail || "admin",
            status: "Sucesso",
            timestamp: new Date(),
        });

        return {
            status: result.status,
            action: data.action,
            detail: result.detail,
        };
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        logger.error({ error, deviceId: data.deviceId, action: data.action, jobId: job.id }, "CPE CWMP task failed");

        try {
            await createAuditLog({
                deviceId: data.deviceId,
                serialNumber: data.serialNumber,
                action: auditMeta.action,
                details: `Falha ao executar ${data.action}: ${errorMessage}`,
                user: data.userEmail || "admin",
                status: "Falha",
                timestamp: new Date(),
            });
        } catch (auditError) {
            logger.error({ auditError, jobId: job.id }, "Failed to create audit log for CPE CWMP failure");
        }

        throw error;
    }
}
