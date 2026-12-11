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

export const pingBodySchema = z.object({
    host: z
        .string()
        .trim()
        .min(1, "Host é obrigatório")
        .max(253)
        .regex(/^[a-zA-Z0-9.:-]+$/, "Host inválido"),
    count: z.coerce.number().int().min(1).max(10).default(4),
    timeout: z.coerce.number().int().min(500).max(30000).default(1000),
    dataBlockSize: z.coerce.number().int().min(32).max(65535).default(64),
});

export const tracerouteBodySchema = z.object({
    host: z
        .string()
        .trim()
        .min(1, "Host é obrigatório")
        .max(253)
        .regex(/^[a-zA-Z0-9.:-]+$/, "Host inválido"),
    maxHops: z.coerce.number().int().min(1).max(64).default(30),
    timeout: z.coerce.number().int().min(500).max(30000).default(5000),
});

export const updateCpeSchema = z
    .object({
        modelName: z.string().trim().min(1).optional(),
        ipAddress: z.string().trim().optional(),
        pppoeUser: z.string().trim().optional(),
        latitude: z.coerce.number().min(-90).max(90).optional(),
        longitude: z.coerce.number().min(-180).max(180).optional(),
        address: z.string().trim().max(255).optional(),
        city: z.string().trim().max(120).optional(),
        state: z.string().trim().max(60).optional(),
    })
    .strict()
    .refine(data => Object.keys(data).length > 0, {
        message: "Informe ao menos um campo para atualizar",
    });

export const scheduleTaskBodySchema = scheduleTaskSchema.refine(
    data => new Date(data.time).getTime() > Date.now(),
    { message: "A data do agendamento deve ser futura", path: ["time"] },
);

export type UpdateCpeInput = z.infer<typeof updateCpeSchema>;