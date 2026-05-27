import { Request, Response } from 'express';
import ServiceDefinition from '../models/ServiceDefinition';
import AuditLog from '../models/AuditLog';

export class ServiceController {
  public static async listDefinitions(req: Request, res: Response) {
    try {
      const defs = await ServiceDefinition.find().populate('templateId');
      res.json(defs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch service definitions' });
    }
  }

  public static async createDefinition(req: Request, res: Response) {
    try {
      const def = new ServiceDefinition(req.body);
      await def.save();
      
      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'SERVICE',
        action: 'Create Service Definition',
        details: `Serviço "${def.name}" definido.`,
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(201).json(def);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create service definition' });
    }
  }
}
