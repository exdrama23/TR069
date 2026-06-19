import { Request, Response } from 'express';
import { z } from 'zod';
import { TemplateService } from '../services/TemplateService';
import { templateConfigQueue } from '../queues/templateQueue';
import AuditLog from '../shared/models/AuditLog';

const createTemplateSchema = z.object({
  name: z.string().min(3),
  targetVendor: z.string().optional(),
  targetModel: z.string().optional(),
  parameters: z.record(z.string(), z.any()),
  requiredVariables: z.array(z.string()),
});

const updateTemplateSchema = z.object({
  name: z.string().min(3).optional(),
  targetVendor: z.string().optional(),
  targetModel: z.string().optional(),
  parameters: z.record(z.string(), z.any()).optional(),
  requiredVariables: z.array(z.string()).optional(),
});

const applyTemplateSchema = z.object({
  templateId: z.string().length(24),
  deviceIds: z.array(z.string()).min(1),
  variables: z.record(z.string(), z.any()),
});

export class TemplateController {
  public static async create(req: Request, res: Response) {
    try {
      const data = createTemplateSchema.parse(req.body);
      const template = await TemplateService.createTemplate({
        ...data,
        createdBy: (req as any).user?.email || 'admin',
      });
      res.status(201).json(template);
    } catch (error: any) {
      res.status(400).json({ error: error.errors || error.message });
    }
  }

  public static async update(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const data = updateTemplateSchema.parse(req.body);
      const template = await TemplateService.updateTemplate(id, data);
      if (!template) {
        res.status(404).json({ error: 'Template não encontrado' });
        return;
      }
      res.json(template);
    } catch (error: any) {
      res.status(400).json({ error: error.errors || error.message });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const template = await TemplateService.deleteTemplate(id);
      if (!template) {
        res.status(404).json({ error: 'Template não encontrado' });
        return;
      }
      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'TEMPLATE',
        action: 'Template Deleted',
        details: `Template "${template.name}" removido.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });
      res.json({ message: 'Template removido com sucesso' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const templates = await TemplateService.listTemplates();
      res.json(templates);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async applyBulk(req: Request, res: Response) {
    try {
      const { templateId, deviceIds, variables } = applyTemplateSchema.parse(req.body);

      // Validação inicial do template
      await TemplateService.buildConfig(templateId, variables);

      const jobs = deviceIds.map(deviceId => ({
        name: 'apply-template',
        data: { deviceId, templateId, dynamicVariables: variables },
        opts: {
          jobId: `tpl-${templateId}-${deviceId}-${Date.now()}`,
          removeOnComplete: true,
        }
      }));

      await templateConfigQueue.addBulk(jobs);

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'BULK-TPL',
        action: 'Bulk Template Application Started',
        details: `Aplicação do template ${templateId} iniciada para ${deviceIds.length} dispositivos.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json({ message: 'Processamento em massa enfileirado', count: deviceIds.length });
    } catch (error: any) {
      res.status(400).json({ error: error.errors || error.message });
    }
  }
}
