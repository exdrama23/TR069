import { Request, Response } from 'express';
import { z } from 'zod';
import ServiceDefinition from '../shared/models/ServiceDefinition';
import ServiceInstance from '../shared/models/ServiceInstance';
import AuditLog from '../shared/models/AuditLog';
import { serviceQueue } from '../queues/serviceQueue';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import { validateScript } from '../services/script-engine/validation.service';
import { prepareExecution } from '../services/script-engine/execution.service';
import { SUPPORTED_LANGUAGES, LANGUAGE_LABELS, SCRIPT_LIMITS } from '../services/script-engine/types';

const languageSchema = z.enum(SUPPORTED_LANGUAGES);

const createDefinitionSchema = z.object({
  name: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres'),
  description: z.string().optional(),
  script: z.string().default(''),
  language: languageSchema.default('javascript'),
  variables: z.array(z.object({
    key: z.string().min(1),
    label: z.string().default(''),
    type: z.enum(['string', 'number', 'boolean']),
    required: z.boolean().default(false),
  })).default([]),
});

const updateDefinitionSchema = createDefinitionSchema.partial();

const createInstanceSchema = z.object({
  definitionId: z.string().length(24, 'ID da definição inválido'),
  deviceId: z.string().min(1, 'ID do dispositivo é obrigatório'),
  serialNumber: z.string().optional(),
  variableValues: z.record(z.string(), z.string()).default({}),
});

const validateScriptSchema = z.object({
  script: z.string().max(SCRIPT_LIMITS.maxChars, `Script excede limite de ${SCRIPT_LIMITS.maxChars} caracteres`),
  language: languageSchema,
  variables: z.array(z.string()).optional(),
  extraPathPrefixes: z.array(z.string()).optional(),
});

export class ServiceController {
  // --- Definitions CRUD ---

  public static async listDefinitions(req: Request, res: Response) {
    try {
      const defs = await ServiceDefinition.find()
        .sort({ createdAt: -1 })
        .lean();
      res.json(defs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getDefinition(req: Request, res: Response) {
    try {
      const def = await ServiceDefinition.findById(req.params.id).lean();
      if (!def) {
        return res.status(404).json({ error: 'Definição não encontrada' });
      }
      res.json(def);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async createDefinition(req: Request, res: Response) {
    try {
      const data = createDefinitionSchema.parse(req.body);

      if (data.script?.trim()) {
        const varKeys = (data.variables || []).map(v => v.key);
        const validation = validateScript({
          language: data.language || 'javascript',
          script: data.script,
          allowedVariables: varKeys,
        });
        if (!validation.valid) {
          const msgs = validation.errors.map(e => `Linha ${e.line}: ${e.message}`).join(' | ');
          return res.status(400).json({ error: `Script inválido: ${msgs}` });
        }
      }

      const def = new ServiceDefinition(data);
      await def.save();

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'SERVICE',
        action: 'Create Service Definition',
        details: `Serviço "${def.name}" criado (linguagem: ${LANGUAGE_LABELS[def.language]}).`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(def);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.issues });
      }
      res.status(500).json({ error: error.message });
    }
  }

  public static async updateDefinition(req: Request, res: Response) {
    try {
      const data = updateDefinitionSchema.parse(req.body);

      if (data.script?.trim()) {
        const varKeys = (data.variables || []).map(v => v.key);
        const validation = validateScript({
          language: data.language || 'javascript',
          script: data.script,
          allowedVariables: varKeys,
        });
        if (!validation.valid) {
          const msgs = validation.errors.map(e => `Linha ${e.line}: ${e.message}`).join(' | ');
          return res.status(400).json({ error: `Script inválido: ${msgs}` });
        }
      }

      const def = await ServiceDefinition.findByIdAndUpdate(
        req.params.id,
        { $set: data },
        { new: true, runValidators: true }
      );
      if (!def) {
        return res.status(404).json({ error: 'Definição não encontrada' });
      }

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'SERVICE',
        action: 'Update Service Definition',
        details: `Serviço "${def.name}" atualizado.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json(def);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.issues });
      }
      res.status(500).json({ error: error.message });
    }
  }

  public static async deleteDefinition(req: Request, res: Response) {
    try {
      const def = await ServiceDefinition.findByIdAndDelete(req.params.id);
      if (!def) {
        return res.status(404).json({ error: 'Definição não encontrada' });
      }

      await ServiceInstance.deleteMany({ definitionId: req.params.id as any });

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'SERVICE',
        action: 'Delete Service Definition',
        details: `Serviço "${def.name}" removido.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json({ message: 'Definição removida' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  // --- Instances CRUD ---

  public static async listInstances(req: Request, res: Response) {
    try {
      const { deviceId, status } = req.query;
      const filter: any = {};
      if (deviceId) filter.deviceId = deviceId;
      if (status) filter.status = status;

      const instances = await ServiceInstance.find(filter)
        .populate('definitionId', 'name language')
        .sort({ createdAt: -1 })
        .lean();
      res.json(instances);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async createInstance(req: Request, res: Response) {
    try {
      const data = createInstanceSchema.parse(req.body);

      const definition = await ServiceDefinition.findById(data.definitionId);
      if (!definition) {
        return res.status(404).json({ error: 'Definição de serviço não encontrada' });
      }

      const requiredVars = definition.variables.filter(v => v.required).map(v => v.key);
      const missing = requiredVars.filter(k => !data.variableValues[k]);
      if (missing.length > 0) {
        return res.status(400).json({
          error: `Variáveis obrigatórias não preenchidas: ${missing.join(', ')}`
        });
      }

      const instance = new ServiceInstance({
        definitionId: data.definitionId,
        deviceId: data.deviceId,
        serialNumber: data.serialNumber,
        variableValues: data.variableValues,
        status: 'pending',
        logs: [{ time: new Date(), message: 'Instância criada, aguardando processamento...' }],
        createdBy: (req as any).user?.email || 'unknown',
      });
      await instance.save();

      await serviceQueue.add('execute-service', {
        instanceId: instance._id.toString(),
      }, {
        jobId: `svc-${instance._id}`,
        removeOnComplete: true,
      });

      await AuditLog.create({
        deviceId: data.deviceId,
        serialNumber: data.serialNumber || 'UNKNOWN',
        action: 'Create Service Instance',
        details: `Instância do serviço "${definition.name}" criada para ${data.deviceId}.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(instance);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.issues });
      }
      res.status(500).json({ error: error.message });
    }
  }

  public static async getInstance(req: Request, res: Response) {
    try {
      const instance = await ServiceInstance.findById(req.params.id)
        .populate('definitionId', 'name script language variables')
        .lean();
      if (!instance) {
        return res.status(404).json({ error: 'Instância não encontrada' });
      }
      res.json(instance);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async retryInstance(req: Request, res: Response) {
    try {
      const instance = await ServiceInstance.findById(req.params.id);
      if (!instance) {
        return res.status(404).json({ error: 'Instância não encontrada' });
      }

      const definition = await ServiceDefinition.findById(instance.definitionId);
      if (!definition) {
        return res.status(400).json({ error: 'Definição de serviço não encontrada' });
      }

      instance.status = 'running';
      instance.startedAt = new Date();
      instance.logs = [{ time: new Date(), message: 'Reexecução iniciada...' }];
      await instance.save();

      const executionResult = prepareExecution({
        language: definition.language || 'javascript',
        script: definition.script,
        variables: instance.variableValues || {},
      });

      if (!executionResult.success) {
        for (const err of executionResult.errors) {
          instance.logs.push({ time: new Date(), message: `ERRO (linha ${err.line}): ${err.message}` });
        }
        instance.status = 'failed';
        instance.completedAt = new Date();
        instance.logs.push({ time: new Date(), message: 'Instância falhou na validação.' });
        await instance.save();
        return res.json(instance);
      }

      for (const task of executionResult.tasks) {
        try {
          await GenieAcsService.setParameter(instance.deviceId, task.path, task.value);
          instance.logs.push({ time: new Date(), message: `✓ ${task.path} = ${task.value}` });
        } catch (err: any) {
          instance.logs.push({ time: new Date(), message: `✗ ${task.path} — ERRO: ${err.message}` });
        }
      }

      instance.status = 'success';
      instance.completedAt = new Date();
      instance.logs.push({ time: new Date(), message: 'Instância concluída.' });
      await instance.save();

      await AuditLog.create({
        deviceId: instance.deviceId,
        serialNumber: instance.serialNumber || 'UNKNOWN',
        action: 'Retry Service Instance',
        details: `Instância ${instance._id} reexecutada via retry.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json(instance);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  // --- Script validation ---

  public static async validateScript(req: Request, res: Response) {
    try {
      const data = validateScriptSchema.parse(req.body);
      const result = validateScript({
        language: data.language,
        script: data.script,
        allowedVariables: data.variables,
        extraPathPrefixes: data.extraPathPrefixes,
      });
      res.json(result);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.issues });
      }
      res.status(500).json({ error: error.message });
    }
  }

  // --- Legacy test-script (deprecated, kept for backward compat) ---

  public static async testScript(req: Request, res: Response) {
    try {
      const { deviceId, script, variableValues, language } = req.body;
      if (!deviceId || !script) {
        return res.status(400).json({ error: 'deviceId e script são obrigatórios' });
      }

      const lang = language || 'javascript';
      const executionResult = prepareExecution({
        language: lang,
        script,
        variables: variableValues || {},
      });

      if (!executionResult.success) {
        return res.status(400).json({
          error: 'Falha na validação do script',
          errors: executionResult.errors,
        });
      }

      const results: { parameter: string; value: string; success: boolean; error?: string }[] = [];

      for (const task of executionResult.tasks) {
        try {
          await GenieAcsService.setParameter(deviceId, task.path, task.value);
          results.push({ parameter: task.path, value: task.value, success: true });
        } catch (err: any) {
          results.push({ parameter: task.path, value: task.value, success: false, error: err.message });
        }
      }

      res.json({ deviceId, language: lang, results });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
