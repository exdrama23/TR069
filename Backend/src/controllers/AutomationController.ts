import { Request, Response } from 'express';
import Automation from '../models/Automation';
import AuditLog from '../models/AuditLog';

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
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(201).json(automation);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create automation' });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const automations = await Automation.find().populate('templateId');
      res.json(automations);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch automations' });
    }
  }

  public static async toggle(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const automation = await Automation.findById(id);
      if (!automation) return res.status(404).json({ error: 'Not found' });

      automation.isActive = !automation.isActive;
      await automation.save();

      res.json(automation);
    } catch (error) {
      res.status(500).json({ error: 'Failed to toggle automation' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await Automation.findByIdAndDelete(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete automation' });
    }
  }
}
