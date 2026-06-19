import { Request, Response } from 'express';
import AuditLog from '../../shared/models/AuditLog';
import { qs } from '../../core/utils/query';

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
      const deviceId = qs(req.params.deviceId);
      if (!deviceId) return res.status(400).json({ error: 'Device ID is required' });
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
