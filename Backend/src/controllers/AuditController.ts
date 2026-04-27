import { Request, Response } from 'express';
import AuditLog from '../models/AuditLog';

class AuditController {
  static async getAll(req: Request, res: Response) {
    try {
      const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(50);
      res.json(logs);
    } catch (error) {
      console.error('AuditController Error [getAll]:', error);
      res.status(500).json({ error: 'Failed to fetch audit logs' });
    }
  }

  static async getByDevice(req: Request, res: Response) {
    try {
      const { deviceId } = req.params;
      const logs = await AuditLog.find({
        $or: [
          { deviceId: deviceId },
          { serialNumber: deviceId }
        ]
      } as any).sort({ timestamp: -1 }).limit(20);
      res.json(logs);
    } catch (error) {
      console.error('AuditController Error [getByDevice]:', error);
      res.status(500).json({ error: 'Failed to fetch device logs' });
    }
  }
}

export default AuditController;
