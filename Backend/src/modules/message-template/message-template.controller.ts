import { Request, Response } from 'express';
import { z } from 'zod';
import MessageTemplate from '../../shared/models/MessageTemplate';
import AuditLog from '../../shared/models/AuditLog';

const messageTemplateSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  protocol: z.enum(['USP', 'CWMP']),
  payload: z.string().min(1),
  isDefault: z.boolean().optional(),
  language: z.enum(['javascript', 'json', 'xml']).optional(),
});

const updateMessageTemplateSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.string().optional(),
  protocol: z.enum(['USP', 'CWMP']).optional(),
  payload: z.string().optional(),
  isDefault: z.boolean().optional(),
  language: z.enum(['javascript', 'json', 'xml']).optional(),
});

export class MessageTemplateController {
  public static async create(req: Request, res: Response) {
    try {
      const data = messageTemplateSchema.parse(req.body);
      const template = new MessageTemplate(data);
      await template.save();
      res.status(201).json(template);
    } catch (error: any) {
      res.status(400).json({ error: error.errors || error.message });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const templates = await MessageTemplate.find().sort({ name: 1 });
      res.json(templates);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getById(req: Request, res: Response) {
    try {
      const template = await MessageTemplate.findById(req.params.id);
      if (!template) {
        res.status(404).json({ error: 'Template não encontrado' });
        return;
      }
      res.json(template);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const data = updateMessageTemplateSchema.parse(req.body);
      const template = await MessageTemplate.findByIdAndUpdate(id, data, { new: true, runValidators: true });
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
      const template = await MessageTemplate.findByIdAndDelete(req.params.id);
      if (!template) {
        res.status(404).json({ error: 'Template não encontrado' });
        return;
      }
      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'MSG-TPL',
        action: 'Message Template Deleted',
        details: `Template de mensagem "${template.name}" removido.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });
      res.json({ message: 'Template removido com sucesso' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
}
