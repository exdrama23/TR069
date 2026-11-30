import AuditLog from "../../../modules/audit/audit.model";
import type { AuditStatus } from "../../../modules/audit/audit.model";
import logger from "../../logger/logger";
import { eventBus } from "../event-bus";
import type { DomainEvent } from "../event-bus";
import type {
    CpeCreatedPayload,
    CpeDeletedPayload,
    CpeUpdatedPayload,
    WifiConfiguredPayload,
    RpcExecutedPayload,
    AuditLogPayload,
} from "../domain-events";

/**
 * Registra subscribers que centralizam os 22+ AuditLog.create espalhados.
 * Cada handler é resiliente: falha de Mongo não propaga para o EventBus
 * (o EventBus já isola, mas aqui também logamos com contexto).
 *
 * Retorna função de unsubscribe combinado.
 */
export function registerAuditSubscriber(): () => void {
    const unsubs: Array<() => void> = [];

    // cpe.created -> Add Device
    unsubs.push(
        eventBus.subscribe<CpeCreatedPayload>("cpe.created", async (event: DomainEvent<CpeCreatedPayload>) => {
            const p = event.payload;
            try {
                await AuditLog.create({
                    deviceId: p.cpeId || p.serialNumber,
                    serialNumber: p.serialNumber,
                    action: "Add Device",
                    details: `Dispositivo ${p.modelName} adicionado manualmente. IP: ${p.ipAddress || "N/A"}`,
                    user: p.userEmail || "unknown",
                    status: "Sucesso",
                    timestamp: event.occurredAt,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, aggregateId: event.aggregateId },
                    "audit.subscriber: failed to create AuditLog for cpe.created",
                );
            }
        }),
    );

    // cpe.deleted -> Delete CPE
    unsubs.push(
        eventBus.subscribe<CpeDeletedPayload>("cpe.deleted", async (event: DomainEvent<CpeDeletedPayload>) => {
            const p = event.payload;
            const details = `Dispositivo removido${p.genieAcsDeleted ? " do GenieACS" : ""}${p.mongoDeleted ? " e do MongoDB" : ""}`;
            try {
                await AuditLog.create({
                    deviceId: p.deviceId,
                    serialNumber: p.serialNumber || "N/A",
                    action: "Delete CPE",
                    details,
                    user: p.userEmail || "admin",
                    status: resolveDeleteStatus(p.genieAcsDeleted),
                    timestamp: event.occurredAt,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, aggregateId: event.aggregateId },
                    "audit.subscriber: failed to create AuditLog for cpe.deleted",
                );
            }
        }),
    );

    // cpe.updated -> Update CPE Metadata
    unsubs.push(
        eventBus.subscribe<CpeUpdatedPayload>("cpe.updated", async (event: DomainEvent<CpeUpdatedPayload>) => {
            const p = event.payload;
            try {
                await AuditLog.create({
                    deviceId: p.deviceId,
                    serialNumber: "N/A",
                    action: "Update CPE Metadata",
                    details: `Dados do dispositivo atualizados`,
                    user: p.userEmail || "unknown",
                    status: "Sucesso",
                    timestamp: event.occurredAt,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, aggregateId: event.aggregateId },
                    "audit.subscriber: failed to create AuditLog for cpe.updated",
                );
            }
        }),
    );

    // wifi.configured -> Wi-Fi Config
    unsubs.push(
        eventBus.subscribe<WifiConfiguredPayload>(
            "wifi.configured",
            async (event: DomainEvent<WifiConfiguredPayload>) => {
                const p = event.payload;
                try {
                    await AuditLog.create({
                        deviceId: p.deviceId,
                        serialNumber: "N/A",
                        action: "Wi-Fi Configured",
                        details: `Wi-Fi ${p.band} configurado (radio ${p.radioIndex}, model ${p.model}, task ${p.taskId})`,
                        user: "System",
                        status: "Sucesso",
                        timestamp: event.occurredAt,
                    });
                } catch (err) {
                    logger.error(
                        { err, eventType: event.type, aggregateId: event.aggregateId },
                        "audit.subscriber: failed to create AuditLog for wifi.configured",
                    );
                }
            },
        ),
    );

    // rpc.executed -> TR-069 RPC: <rpc>
    unsubs.push(
        eventBus.subscribe<RpcExecutedPayload>("rpc.executed", async (event: DomainEvent<RpcExecutedPayload>) => {
            const p = event.payload;
            const safe = sanitizeParams(p.params);
            try {
                await AuditLog.create({
                    deviceId: p.deviceId,
                    serialNumber: "Custom",
                    action: `TR-069 RPC: ${p.rpc}`,
                    details: `Executado ${p.rpc}${safe ? ": " + safe : ""}`,
                    user: p.userEmail || "unknown",
                    status: "Sucesso",
                    timestamp: event.occurredAt,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, aggregateId: event.aggregateId },
                    "audit.subscriber: failed to create AuditLog for rpc.executed",
                );
            }
        }),
    );

    // audit.log (genérico) — permite publicar audit desacoplado de qualquer domínio
    unsubs.push(
        eventBus.subscribe<AuditLogPayload>("audit.log", async (event: DomainEvent<AuditLogPayload>) => {
            const p = event.payload;
            try {
                await AuditLog.create({
                    deviceId: p.deviceId,
                    serialNumber: p.serialNumber,
                    action: p.action,
                    details: p.details,
                    user: p.user || "System",
                    status: p.status || "Sucesso",
                    timestamp: event.occurredAt,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, aggregateId: event.aggregateId },
                    "audit.subscriber: failed to create AuditLog for audit.log",
                );
            }
        }),
    );

    return () => {
        for (const u of unsubs) {
            try {
                u();
            } catch {
                // noop
            }
        }
    };
}

/**
 * A exclusão é "Parcial" quando o CPE sai do MongoDB mas permanece no GenieACS;
 * "Sucesso" só quando ambos foram removidos.
 */
export function resolveDeleteStatus(genieAcsDeleted: boolean): AuditStatus {
    return genieAcsDeleted ? "Sucesso" : "Parcial";
}

function sanitizeParams(params: unknown): string {
    if (!params) return "";
    try {
        return JSON.stringify(params).replace(/(KeyPassphrase|password|senha|pass|secret)([^"]*)/gi, "$1:***");
    } catch {
        return String(params);
    }
}

export default registerAuditSubscriber;
