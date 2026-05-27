import { Request, Response } from 'express';
import BulkAction from '../models/BulkAction.js';
import AuditLog from '../models/AuditLog.js';
import logger from '../services/logger.js';

export class BulkActionController {
  public static async create(req: Request, res: Response) {
    try {
      const { name, description, type, devicesCount, start, end, payload, deviceIds } = req.body;
      
      const newAction = new BulkAction({
        name,
        description,
        type,
        devicesCount,
        start,
        end,
        payload,
        status: 'Programado',
        deviceIds: deviceIds || []
      });

      const savedAction = await newAction.save();

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'BULK',
        action: 'Create Bulk Action',
        details: `Ação em massa "${name}" agendada para ${devicesCount} dispositivos.`,
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(201).json(savedAction);
    } catch (error) {
      logger.error({ error }, 'Error creating bulk action');
      res.status(500).json({ error: 'Failed to create bulk action' });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const actions = await BulkAction.find().sort({ createdAt: -1 });
      res.json(actions);
    } catch (error) {
      logger.error({ error }, 'Error listing bulk actions');
      res.status(500).json({ error: 'Failed to fetch bulk actions' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await BulkAction.findByIdAndDelete(id);
      res.json({ message: 'Bulk action deleted' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete bulk action' });
    }
  }
}
