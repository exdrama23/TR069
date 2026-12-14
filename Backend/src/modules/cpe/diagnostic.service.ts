import "reflect-metadata";
import type { Request, Response } from "express";
import { container } from "../../core/di/container";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import { qs } from "../../core/utils/query";
import { success } from "../../core/utils/response";
import { AppError, NotFoundError, ValidationError } from "../../core/utils/errorClasses";
import type { AuthRequest } from "../../core/middleware/types";
import { Auth, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { pingBodySchema, tracerouteBodySchema } from "./dto/cpe.schema";
import { PERMISSIONS } from "../../core/middleware/permissions";
import type { GenieAcsDevice } from "./types/genie-acs-device.type";
import { cpeCwmpQueue } from "./queues/cpe-cwmp.queue";

interface DiagnosticPaths {
    Device?: {
        IP?: {
            Diagnostics?: {
                IPPing?: { DiagnosticsState?: { _value?: string } };
                TraceRoute?: { DiagnosticsState?: { _value?: string } };
            };
        };
    };
    InternetGatewayDevice?: {
        IPPingDiagnostics?: { DiagnosticsState?: { _value?: string } };
        TraceRouteDiagnostics?: { DiagnosticsState?: { _value?: string } };
    };
}

type DiagnosticDevice = GenieAcsDevice & DiagnosticPaths;

export class DiagnosticService {
    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_EXECUTE)
    @Validate(pingBodySchema, "body")
    static async runPing(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID do dispositivo é obrigatório");

        const { host, count, timeout, dataBlockSize } = req.body;
        const genieAdapter = container.resolve(GenieNbiAdapter);
        const devices = await genieAdapter.getDevices({ _id: id });
        if (!devices || devices.length === 0) throw new NotFoundError("Dispositivo");

        const device = devices[0]! as DiagnosticDevice;
        const isTr181 = !!device["Device"];
        const paramBase = isTr181 ? "Device.IP.Diagnostics.IPPing." : "InternetGatewayDevice.IPPingDiagnostics.";

        const currentState = isTr181
            ? device.Device?.IP?.Diagnostics?.IPPing?.DiagnosticsState?._value
            : device.InternetGatewayDevice?.IPPingDiagnostics?.DiagnosticsState?._value;
        if (currentState === "Requested" || currentState === "Running") {
            throw new AppError("Já existe um ping em andamento. Aguarde a conclusão.", 409, "CONFLICT");
        }

        const params: [string, unknown, string][] = [
            [`${paramBase}Host`, host, "xsd:string"],
            [`${paramBase}NumberOfRepetitions`, count || 4, "xsd:unsignedInt"],
            [`${paramBase}Timeout`, timeout || 1000, "xsd:unsignedInt"],
            [`${paramBase}DataBlockSize`, dataBlockSize || 64, "xsd:unsignedInt"],
            [`${paramBase}DiagnosticsState`, "Requested", "xsd:string"],
        ];

        const job = await cpeCwmpQueue.add(`ping_${id}`, {
            action: "ping",
            deviceId: id,
            serialNumber: device.DeviceID?.SerialNumber || id,
            userEmail: (req as AuthRequest).user?.email || "unknown",
            host,
            params,
        });

        return success(res, { jobId: job.id ?? "", state: "Queued" }, "Diagnóstico de ping enfileirado", 202);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_EXECUTE)
    @Validate(tracerouteBodySchema, "body")
    static async runTraceroute(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID do dispositivo é obrigatório");

        const { host, maxHops, timeout } = req.body;
        const genieAdapter = container.resolve(GenieNbiAdapter);
        const devices = await genieAdapter.getDevices({ _id: id });
        if (!devices || devices.length === 0) throw new NotFoundError("Dispositivo");

        const device = devices[0]! as DiagnosticDevice;
        const isTr181 = !!device["Device"];
        const paramBase = isTr181
            ? "Device.IP.Diagnostics.TraceRoute."
            : "InternetGatewayDevice.TraceRouteDiagnostics.";

        const currentState = isTr181
            ? device.Device?.IP?.Diagnostics?.TraceRoute?.DiagnosticsState?._value
            : device.InternetGatewayDevice?.TraceRouteDiagnostics?.DiagnosticsState?._value;
        if (currentState === "Requested" || currentState === "Running") {
            throw new AppError("Já existe um traceroute em andamento. Aguarde a conclusão.", 409, "CONFLICT");
        }

        const params: [string, unknown, string][] = [
            [`${paramBase}Host`, host, "xsd:string"],
            [`${paramBase}MaxHopCount`, maxHops || 30, "xsd:unsignedInt"],
            [`${paramBase}Timeout`, timeout || 5000, "xsd:unsignedInt"],
            [`${paramBase}DiagnosticsState`, "Requested", "xsd:string"],
        ];

        const job = await cpeCwmpQueue.add(`traceroute_${id}`, {
            action: "traceroute",
            deviceId: id,
            serialNumber: device.DeviceID?.SerialNumber || id,
            userEmail: (req as AuthRequest).user?.email || "unknown",
            host,
            params,
        });

        return success(res, { jobId: job.id ?? "", state: "Queued" }, "Diagnóstico de traceroute enfileirado", 202);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getResults(req: Request, res: Response) {
        const id = qs(req.params.id);
        const type = qs(req.params.type);
        if (!id) throw new ValidationError("ID do dispositivo é obrigatório");
        if (type !== "ping" && type !== "traceroute") {
            throw new ValidationError("Tipo de diagnóstico deve ser ping ou traceroute");
        }

        const genieAdapter = container.resolve(GenieNbiAdapter);
        const devices = await genieAdapter.getDevices({ _id: id });
        if (!devices || devices.length === 0) throw new NotFoundError("Dispositivo");

        const device = devices[0]! as DiagnosticDevice;
        const isTr181 = !!device["Device"];

        let projection: string[] = [];
        const base =
            type === "ping"
                ? isTr181
                    ? "Device.IP.Diagnostics.IPPing."
                    : "InternetGatewayDevice.IPPingDiagnostics."
                : isTr181
                  ? "Device.IP.Diagnostics.TraceRoute."
                  : "InternetGatewayDevice.TraceRouteDiagnostics.";

        if (type === "ping") {
            projection = [
                `${base}DiagnosticsState`,
                `${base}SuccessCount`,
                `${base}FailureCount`,
                `${base}AverageResponseTime`,
                `${base}MinimumResponseTime`,
                `${base}MaximumResponseTime`,
            ];
        } else {
            projection = [
                `${base}DiagnosticsState`,
                `${base}ResponseTime`,
                `${base}RouteHopsNumberOfEntries`,
                `${base}RouteHops.*`,
            ];
        }

        const freshDevice = await genieAdapter.getDiagnosticResults(id, projection);
        if (!freshDevice) throw new NotFoundError("Resultados do diagnóstico");

        let result = null;
        if (type === "ping") {
            result = isTr181
                ? freshDevice.Device?.IP?.Diagnostics?.IPPing
                : freshDevice.InternetGatewayDevice?.IPPingDiagnostics;
        } else {
            result = isTr181
                ? freshDevice.Device?.IP?.Diagnostics?.TraceRoute
                : freshDevice.InternetGatewayDevice?.TraceRouteDiagnostics;
        }

        return success(res, result || { DiagnosticsState: "None" });
    }
}
