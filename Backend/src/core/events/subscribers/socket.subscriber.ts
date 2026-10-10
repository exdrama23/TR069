import logger from "../../logger/logger";
import { emitDeviceEvent } from "../../sockets";
import { eventBus } from "../event-bus";
import type { DomainEvent } from "../event-bus";
import type {
    CpeCreatedPayload,
    CpeDeletedPayload,
    CpeUpdatedPayload,
    WifiConfiguredPayload,
    WifiConfigFailedPayload,
    RpcExecutedPayload,
} from "../domain-events";

/**
 * Desacopla workers/services de `emitDeviceEvent` direto.
 * Traduz DomainEvents → eventos socket.io por device room.
 *
 * Retorna função de unsubscribe combinado.
 */
export function registerSocketSubscriber(): () => void {
    const unsubs: Array<() => void> = [];

    unsubs.push(
        eventBus.subscribe<CpeCreatedPayload>("cpe.created", (event: DomainEvent<CpeCreatedPayload>) => {
            const p = event.payload;
            const deviceId = p.cpeId || p.serialNumber;
            try {
                emitDeviceEvent(deviceId, "cpe:created", {
                    deviceId,
                    serialNumber: p.serialNumber,
                    modelName: p.modelName,
                    genieAcsId: p.genieAcsId,
                    occurredAt: event.occurredAt,
                    correlationId: event.correlationId,
                });
            } catch (err) {
                logger.error({ err, eventType: event.type, deviceId }, "socket.subscriber: failed to emit cpe.created");
            }
        }),
    );

    unsubs.push(
        eventBus.subscribe<CpeDeletedPayload>("cpe.deleted", (event: DomainEvent<CpeDeletedPayload>) => {
            const p = event.payload;
            try {
                emitDeviceEvent(p.deviceId, "cpe:deleted", {
                    deviceId: p.deviceId,
                    serialNumber: p.serialNumber,
                    genieAcsDeleted: p.genieAcsDeleted,
                    mongoDeleted: p.mongoDeleted,
                    occurredAt: event.occurredAt,
                    correlationId: event.correlationId,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, deviceId: p.deviceId },
                    "socket.subscriber: failed to emit cpe.deleted",
                );
            }
        }),
    );

    unsubs.push(
        eventBus.subscribe<CpeUpdatedPayload>("cpe.updated", (event: DomainEvent<CpeUpdatedPayload>) => {
            const p = event.payload;
            try {
                emitDeviceEvent(p.deviceId, "cpe:updated", {
                    deviceId: p.deviceId,
                    updates: p.updates,
                    occurredAt: event.occurredAt,
                    correlationId: event.correlationId,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, deviceId: p.deviceId },
                    "socket.subscriber: failed to emit cpe.updated",
                );
            }
        }),
    );

    unsubs.push(
        eventBus.subscribe<WifiConfiguredPayload>("wifi.configured", (event: DomainEvent<WifiConfiguredPayload>) => {
            const p = event.payload;
            try {
                emitDeviceEvent(p.deviceId, "wifi:config:completed", {
                    jobId: p.taskId,
                    deviceId: p.deviceId,
                    status: "success",
                    taskId: p.taskId,
                    band: p.band,
                    radioIndex: p.radioIndex,
                    model: p.model,
                    occurredAt: event.occurredAt,
                    correlationId: event.correlationId,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, deviceId: p.deviceId },
                    "socket.subscriber: failed to emit wifi.configured",
                );
            }
        }),
    );

    unsubs.push(
        eventBus.subscribe<WifiConfigFailedPayload>(
            "wifi.config_failed",
            (event: DomainEvent<WifiConfigFailedPayload>) => {
                const p = event.payload;
                try {
                    emitDeviceEvent(p.deviceId, "wifi:config:failed", {
                        deviceId: p.deviceId,
                        status: "failed",
                        band: p.band,
                        error: p.error,
                        occurredAt: event.occurredAt,
                        correlationId: event.correlationId,
                    });
                } catch (err) {
                    logger.error(
                        { err, eventType: event.type, deviceId: p.deviceId },
                        "socket.subscriber: failed to emit wifi.config_failed",
                    );
                }
            },
        ),
    );

    unsubs.push(
        eventBus.subscribe<RpcExecutedPayload>("rpc.executed", (event: DomainEvent<RpcExecutedPayload>) => {
            const p = event.payload;
            try {
                emitDeviceEvent(p.deviceId, "rpc:executed", {
                    deviceId: p.deviceId,
                    rpc: p.rpc,
                    params: p.params,
                    result: p.result,
                    occurredAt: event.occurredAt,
                    correlationId: event.correlationId,
                });
            } catch (err) {
                logger.error(
                    { err, eventType: event.type, deviceId: p.deviceId },
                    "socket.subscriber: failed to emit rpc.executed",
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

export default registerSocketSubscriber;
