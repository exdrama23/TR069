import type { Request, Response } from "express";
import ServiceDefinition from "./models/service-definition.model";
import ServiceInstance from "./models/service-instance.model";
import AuditLog from "../audit/audit.model";
import { serviceQueue } from "./queues/service.queue";
import GenieAcsService from "../../integrations/genieacs/genieacs.service";
import { validateScript } from "./script-engine/validation.service";
import { prepareExecution } from "./script-engine/execution.service";
import { LANGUAGE_LABELS } from "./script-engine/types";
import { success, created } from "../../core/utils/response";
import { Auth, RateLimit, RequirePermissions, Validate } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";
import {
    createDefinitionSchema,
    updateDefinitionSchema,
    createInstanceSchema,
    validateScriptSchema,
} from "./dto/service.schema";
import type {
    CreateDefinitionInput,
    UpdateDefinitionInput,
    CreateInstanceInput,
    ValidateScriptInput,
} from "./dto/service.schema";
import { AuthRequest } from "../../core/middleware/types";

export class ServiceController {
    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_VIEW)
    static async listDefinitions(req: Request, res: Response) {
        const defs = await ServiceDefinition.find().sort({ createdAt: -1 }).lean();
        return success(res, defs);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_VIEW)
    static async getDefinition(req: Request, res: Response) {
        const def = await ServiceDefinition.findById(req.params.id).lean();
        if (!def) throw new NotFoundError("Definição");
        return success(res, def);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_MANAGE)
    @Validate(createDefinitionSchema, "body")
    static async createDefinition(req: Request, res: Response) {
        const data = req.body as CreateDefinitionInput;

        if (data.script?.trim()) {
            const varKeys = (data.variables || []).map(v => v.key);
            const validation = validateScript({
                language: data.language || "javascript",
                script: data.script,
                allowedVariables: varKeys,
            });
            if (!validation.valid) {
                const msgs = validation.errors.map(e => `Linha ${e.line}: ${e.message}`).join(" | ");
                throw new ValidationError(`Script inválido: ${msgs}`);
            }
        }

        const def = new ServiceDefinition(data);
        await def.save();

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "SERVICE",
            action: "Create Service Definition",
            details: `Serviço "${def.name}" criado (linguagem: ${LANGUAGE_LABELS[def.language]}).`,
            user: (req as AuthRequest).user?.email || "unknown",
            timestamp: new Date(),
        });

        return created(res, def);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_MANAGE)
    @Validate(updateDefinitionSchema, "body")
    static async updateDefinition(req: Request, res: Response) {
        const data = req.body as UpdateDefinitionInput;

        if (data.script?.trim()) {
            const varKeys = (data.variables || []).map(v => v.key);
            const validation = validateScript({
                language: data.language || "javascript",
                script: data.script,
                allowedVariables: varKeys,
            });
            if (!validation.valid) {
                const msgs = validation.errors.map(e => `Linha ${e.line}: ${e.message}`).join(" | ");
                throw new ValidationError(`Script inválido: ${msgs}`);
            }
        }

        const def = await ServiceDefinition.findByIdAndUpdate(
            req.params.id,
            { $set: data },
            { new: true, runValidators: true },
        );
        if (!def) throw new NotFoundError("Definição");

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "SERVICE",
            action: "Update Service Definition",
            details: `Serviço "${def.name}" atualizado.`,
            user: (req as AuthRequest).user?.email || "unknown",
            timestamp: new Date(),
        });

        return success(res, def);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_MANAGE)
    static async deleteDefinition(req: Request, res: Response) {
        const def = await ServiceDefinition.findByIdAndDelete(req.params.id);
        if (!def) throw new NotFoundError("Definição");

        await ServiceInstance.deleteMany({ definitionId: req.params.id });

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "SERVICE",
            action: "Delete Service Definition",
            details: `Serviço "${def.name}" removido.`,
            user: (req as AuthRequest).user?.email || "unknown",
            timestamp: new Date(),
        });

        return success(res, { message: "Definição removida" });
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_VIEW)
    static async listInstances(req: Request, res: Response) {
        const { deviceId, status } = req.query;
        const filter: Record<string, unknown> = {};
        if (deviceId) filter.deviceId = deviceId;
        if (status) filter.status = status;

        const instances = await ServiceInstance.find(filter)
            .populate("definitionId", "name language")
            .sort({ createdAt: -1 })
            .lean();
        return success(res, instances);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_MANAGE)
    @Validate(createInstanceSchema, "body")
    static async createInstance(req: Request, res: Response) {
        const data = req.body as CreateInstanceInput;

        const definition = await ServiceDefinition.findById(data.definitionId);
        if (!definition) throw new NotFoundError("Definição de serviço");

        const requiredVars = definition.variables.filter(v => v.required).map(v => v.key);
        const missing = requiredVars.filter(k => !data.variableValues[k]);
        if (missing.length > 0) {
            throw new ValidationError(`Variáveis obrigatórias não preenchidas: ${missing.join(", ")}`);
        }

        const instance = new ServiceInstance({
            definitionId: data.definitionId,
            deviceId: data.deviceId,
            serialNumber: data.serialNumber,
            variableValues: data.variableValues,
            status: "pending",
            logs: [{ time: new Date(), message: "Instância criada, aguardando processamento..." }],
            createdBy: (req as AuthRequest).user?.email || "unknown",
        });
        await instance.save();

        await serviceQueue.add(
            "execute-service",
            {
                instanceId: instance._id.toString(),
            },
            {
                jobId: `svc-${instance._id}`,
                removeOnComplete: true,
            },
        );

        await AuditLog.create({
            deviceId: data.deviceId,
            serialNumber: data.serialNumber || "UNKNOWN",
            action: "Create Service Instance",
            details: `Instância do serviço "${definition.name}" criada para ${data.deviceId}.`,
            user: (req as AuthRequest).user?.email || "unknown",
            timestamp: new Date(),
        });

        return created(res, instance);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_VIEW)
    static async getInstance(req: Request, res: Response) {
        const instance = await ServiceInstance.findById(req.params.id)
            .populate("definitionId", "name script language variables")
            .lean();
        if (!instance) throw new NotFoundError("Instância");
        return success(res, instance);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_EXECUTE)
    @RateLimit({ windowMs: 60 * 1000, max: 10, message: "Limite de execuções excedido. Aguarde 1 minuto." })
    static async retryInstance(req: Request, res: Response) {
        const instance = await ServiceInstance.findById(req.params.id);
        if (!instance) throw new NotFoundError("Instância");

        const definition = await ServiceDefinition.findById(instance.definitionId);
        if (!definition) throw new NotFoundError("Definição de serviço");

        instance.status = "running";
        instance.startedAt = new Date();
        instance.logs = [{ time: new Date(), message: "Reexecução iniciada..." }];
        await instance.save();

        const executionResult = prepareExecution({
            language: definition.language || "javascript",
            script: definition.script,
            variables: instance.variableValues || {},
        });

        if (!executionResult.success) {
            for (const err of executionResult.errors) {
                instance.logs.push({ time: new Date(), message: `ERRO (linha ${err.line}): ${err.message}` });
            }
            instance.status = "failed";
            instance.completedAt = new Date();
            instance.logs.push({ time: new Date(), message: "Instância falhou na validação." });
            await instance.save();
            return success(res, instance);
        }

        for (const task of executionResult.tasks) {
            try {
                await GenieAcsService.setParameter(instance.deviceId, task.path, task.value);
                instance.logs.push({ time: new Date(), message: `✓ ${task.path} = ${task.value}` });
            } catch (err: unknown) {
                const message = err instanceof Error ? err.message : String(err);
                instance.logs.push({ time: new Date(), message: `✗ ${task.path} — ERRO: ${message}` });
            }
        }

        instance.status = "success";
        instance.completedAt = new Date();
        instance.logs.push({ time: new Date(), message: "Instância concluída." });
        await instance.save();

        await AuditLog.create({
            deviceId: instance.deviceId,
            serialNumber: instance.serialNumber || "UNKNOWN",
            action: "Retry Service Instance",
            details: `Instância ${instance._id} reexecutada via retry.`,
            user: (req as AuthRequest).user?.email || "unknown",
            timestamp: new Date(),
        });

        return success(res, instance);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_MANAGE)
    @RateLimit({ windowMs: 60 * 1000, max: 30, message: "Limite de validações excedido. Aguarde 1 minuto." })
    @Validate(validateScriptSchema, "body")
    static async validateScript(req: Request, res: Response) {
        const data = req.body as ValidateScriptInput;
        const result = validateScript({
            language: data.language,
            script: data.script,
            allowedVariables: data.variables,
            extraPathPrefixes: data.extraPathPrefixes,
        });
        return success(res, result);
    }

    @Auth()
    @RequirePermissions(PERMISSIONS.SERVICE_EXECUTE)
    @RateLimit({ windowMs: 60 * 1000, max: 10, message: "Limite de execuções excedido. Aguarde 1 minuto." })
    static async testScript(req: Request, res: Response) {
        const { deviceId, script, variableValues, language } = req.body;
        if (!deviceId || !script) throw new ValidationError("deviceId e script são obrigatórios");

        const lang = language || "javascript";
        const executionResult = prepareExecution({
            language: lang,
            script,
            variables: variableValues || {},
        });

        if (!executionResult.success) {
            throw new ValidationError("Falha na validação do script", executionResult.errors);
        }

        const results: { parameter: string; value: string; success: boolean; error?: string }[] = [];

        for (const task of executionResult.tasks) {
            try {
                await GenieAcsService.setParameter(deviceId, task.path, task.value);
                results.push({ parameter: task.path, value: task.value, success: true });
            } catch (err: unknown) {
                results.push({
                    parameter: task.path,
                    value: task.value,
                    success: false,
                    error: err instanceof Error ? err.message : String(err),
                });
            }
        }

        return success(res, { deviceId, language: lang, results });
    }
}
