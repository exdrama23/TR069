import "reflect-metadata";
import type { Request, Response } from "express";
import GenieAcsService from "../../integrations/genieacs/genieacs.service";
import AuditLog from "../audit/audit.model";
import { qs } from "../../core/utils/query";
import type { AuthRequest } from "../../core/middleware/types";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import type { GenieAcsDevice } from "./types/genie-acs-device.type";

/** Campos CWMP de diagnóstico lidos dinamicamente (não modelados em GenieAcsDevice). */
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
    static async runPing(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) return res.status(400).json({ error: "ID do dispositivo é obrigatório" });
        const { host, count, timeout, dataBlockSize } = req.body;
        const devices = await GenieAcsService.getDevices({ _id: id });
        if (!devices || devices.length === 0) return res.status(404).json({ error: "Dispositivo não encontrado" });
        const device = devices[0]! as DiagnosticDevice;
        const isTr181 = !!device["Device"];
        const paramBase = isTr181 ? "Device.IP.Diagnostics.IPPing." : "InternetGatewayDevice.IPPingDiagnostics.";

        const currentState = isTr181
            ? device.Device?.IP?.Diagnostics?.IPPing?.DiagnosticsState?._value
            : device.InternetGatewayDevice?.IPPingDiagnostics?.DiagnosticsState?._value;
        if (currentState === "Requested" || currentState === "Running") {
            return res.status(409).json({ error: "Já existe um ping em andamento. Aguarde a conclusão." });
        }

        const params: [string, unknown, string][] = [
            [`${paramBase}Host`, host, "xsd:string"],
            [`${paramBase}NumberOfRepetitions`, count || 4, "xsd:unsignedInt"],
            [`${paramBase}Timeout`, timeout || 1000, "xsd:unsignedInt"],
            [`${paramBase}DataBlockSize`, dataBlockSize || 64, "xsd:unsignedInt"],
            [`${paramBase}DiagnosticsState`, "Requested", "xsd:string"],
        ];

        await GenieAcsService.setMultipleParameters(id, params);
        await AuditLog.create({
            deviceId: id,
            serialNumber: device.DeviceID?.SerialNumber || id,
            action: "Ping Diagnostic",
            details: `Ping para: ${host}`,
            user: (req as AuthRequest).user?.email || "unknown",
            status: "Sucesso",
            timestamp: new Date(),
        });
        res.json({ message: "Diagnóstico de ping iniciado", state: "Requested" });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_EXECUTE)
    static async runTraceroute(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) return res.status(400).json({ error: "ID do dispositivo é obrigatório" });
        const { host, maxHops, timeout } = req.body;
        const devices = await GenieAcsService.getDevices({ _id: id });
        if (!devices || devices.length === 0) return res.status(404).json({ error: "Dispositivo não encontrado" });
        const device = devices[0]! as DiagnosticDevice;
        const isTr181 = !!device["Device"];
        const paramBase = isTr181
            ? "Device.IP.Diagnostics.TraceRoute."
            : "InternetGatewayDevice.TraceRouteDiagnostics.";

        const currentState = isTr181
            ? device.Device?.IP?.Diagnostics?.TraceRoute?.DiagnosticsState?._value
            : device.InternetGatewayDevice?.TraceRouteDiagnostics?.DiagnosticsState?._value;
        if (currentState === "Requested" || currentState === "Running") {
            return res.status(409).json({ error: "Já existe um traceroute em andamento. Aguarde a conclusão." });
        }

        const params: [string, unknown, string][] = [
            [`${paramBase}Host`, host, "xsd:string"],
            [`${paramBase}MaxHopCount`, maxHops || 30, "xsd:unsignedInt"],
            [`${paramBase}Timeout`, timeout || 5000, "xsd:unsignedInt"],
            [`${paramBase}DiagnosticsState`, "Requested", "xsd:string"],
        ];

        await GenieAcsService.setMultipleParameters(id, params);
        await AuditLog.create({
            deviceId: id,
            serialNumber: device.DeviceID?.SerialNumber || id,
            action: "Traceroute Diagnostic",
            details: `Traceroute para: ${host}`,
            user: (req as AuthRequest).user?.email || "unknown",
            status: "Sucesso",
            timestamp: new Date(),
        });
        res.json({ message: "Diagnóstico de traceroute iniciado", state: "Requested" });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getResults(req: Request, res: Response) {
        const id = qs(req.params.id);
        const type = qs(req.params.type);
        if (!id) return res.status(400).json({ error: "ID do dispositivo é obrigatório" });
        if (type !== "ping" && type !== "traceroute") {
            return res.status(400).json({ error: "Tipo de diagnóstico deve ser ping ou traceroute" });
        }
        const devices = await GenieAcsService.getDevices({ _id: id });
        if (!devices || devices.length === 0) return res.status(404).json({ error: "Dispositivo não encontrado" });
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

        const freshDevice = await GenieAcsService.getDiagnosticResults(id, projection);
        if (!freshDevice) return res.status(404).json({ error: "Resultados do diagnóstico não encontrados" });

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

        res.json(result || { DiagnosticsState: "None" });
    }
}
