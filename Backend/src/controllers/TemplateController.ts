import { Request, Response } from 'express';
import MessageTemplate from '../models/MessageTemplate';
import AuditLog from '../models/AuditLog';

export class TemplateController {
  public static async create(req: Request, res: Response): Promise<void> {
    try {
      const newTemplate = new MessageTemplate(req.body);
      const saved = await newTemplate.save();

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: String(saved._id),
        action: 'Create Template',
        details: `Template "${saved.name}" (${saved.protocol}/${saved.type}) created`,
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(201).json(saved);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  public static async list(req: Request, res: Response): Promise<void> {
    try {
      const templates = await MessageTemplate.find().sort({ createdAt: -1 });
      res.json(templates);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  public static async delete(req: Request, res: Response): Promise<void> {
    try {
      const template = await MessageTemplate.findById(req.params.id);
      await MessageTemplate.findByIdAndDelete(req.params.id);

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: String(req.params.id),
        action: 'Delete Template',
        details: `Template "${template?.name ?? req.params.id}" deleted`,
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Erro ao deletar' });
    }
  }
}
