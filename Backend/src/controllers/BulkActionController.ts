import { Request, Response } from 'express';
import BulkAction from '../models/BulkAction';
import AuditLog from '../models/AuditLog.js';

export class BulkActionController {
  public static async create(req: Request, res: Response): Promise<void> {
    try {
      const newAction = new BulkAction(req.body);
      const savedAction = await newAction.save();

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: savedAction._id.toString(),
        action: 'Create Bulk Action',
        details: `Bulk action "${savedAction.name}" scheduled for ${savedAction.devicesCount} devices`,
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(201).json(savedAction);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  public static async list(req: Request, res: Response): Promise<void> {
    try {
      const actions = await BulkAction.find().sort({ createdAt: -1 });
      res.json(actions);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }
}
