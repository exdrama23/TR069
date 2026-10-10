import { z } from "zod";
import { deviceId } from "../../../shared/schemas/shared/deviceId.schema";
import { paginationSchema } from "../../../shared/schemas/shared/pagination.schema";
import { tr069Path } from "../../../shared/schemas/shared/tr069.schema";

export const getCpesSchema = paginationSchema.extend({
    productClass: z.string().optional(),
    hardwareVersion: z.string().optional(),
    status: z.enum(["Online", "Offline", "Warning"]).optional(),
    search: z.string().optional(),
});

export const getCpeParamsSchema = z.object({
    id: deviceId,
});

export const rebootCpeSchema = z.object({
    id: deviceId,
});

export const syncCpeSchema = z.object({
    id: deviceId,
});

export const customRpcSchema = z.object({
    deviceId,
    parameter: tr069Path,
    value: z.any(),
});

export const scheduleTaskSchema = z.object({
    deviceId: z.string().min(1),
    action: z.enum(["reboot", "sync", "refreshObject"]),
    time: z.string().datetime({ message: "Formato ISO inválido" }),
});

export const createCpeSchema = z.object({
    serialNumber: z.string().min(1, "Serial Number é obrigatório"),
    modelName: z.string().min(1, "Model Name é obrigatório"),
    ipAddress: z.string().optional(),
    pppoeUser: z.string().optional(),
});

export const pingDiagnosticSchema = z.object({
    id: deviceId,
    host: z.string().min(1),
    count: z.coerce.number().int().min(1).max(10).default(4),
    timeout: z.coerce.number().int().min(500).max(30000).default(1000),
    dataBlockSize: z.coerce.number().int().min(32).max(65535).default(64),
});

export const tracerouteDiagnosticSchema = z.object({
    id: deviceId,
    host: z.string().min(1),
    maxHops: z.coerce.number().int().min(1).max(64).default(30),
    timeout: z.coerce.number().int().min(500).max(30000).default(5000),
});

export const getDiagnosticParamsSchema = z.object({
    id: deviceId,
    type: z.enum(["ping", "traceroute"]),
});

export const getConnectedDevicesSchema = z.object({
    id: deviceId,
});

export const getPortsSchema = z.object({
    id: deviceId,
});

export const getHealthSchema = z.object({
    id: deviceId,
});

export const getLogsSchema = z.object({
    id: deviceId,
});

export type GetCpesInput = z.infer<typeof getCpesSchema>;
export type CustomRpcInput = z.infer<typeof customRpcSchema>;
