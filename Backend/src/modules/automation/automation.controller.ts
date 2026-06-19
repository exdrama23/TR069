import { Request, Response } from 'express';
import Automation from '../../shared/models/Automation';
import AuditLog from '../../shared/models/AuditLog';
import { qs } from '../../core/utils/query';

export class AutomationController {
  public static async create(req: Request, res: Response) {
    try {
      const automation = new Automation(req.body);
      await automation.save();
      
      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'AUTO',
        action: 'Create Automation',
        details: `Automação "${automation.name}" criada.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(automation);
    } catch {
      res.status(500).json({ error: 'Failed to create automation' });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const automations = await Automation.find().populate('templateId');
      res.json(automations);
    } catch {
      res.status(500).json({ error: 'Failed to fetch automations' });
    }
  }

  public static async toggle(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'ID is required' });
      const automation = await Automation.findById(id);
      if (!automation) return res.status(404).json({ error: 'Not found' });

      automation.isActive = !automation.isActive;
      await automation.save();

      res.json(automation);
    } catch {
      res.status(500).json({ error: 'Failed to toggle automation' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'ID is required' });
      await Automation.findByIdAndDelete(id);
      res.status(204).send();
    } catch {
      res.status(500).json({ error: 'Failed to delete automation' });
    }
  }
}
