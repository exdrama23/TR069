import { Request, Response } from 'express';
import { z } from 'zod';
import { BackupService } from '../services/BackupService';
import { massBackupQueue } from '../queues/massBackupQueue';
import { qs } from '../core/utils/query';

const requestBackupSchema = z.object({
  deviceId: z.string().min(1),
});

const massBackupSchema = z.object({
  deviceIds: z.array(z.string()).min(1),
});

export class BackupController {
  public static async request(req: Request, res: Response) {
    try {
      const { deviceId } = requestBackupSchema.parse(req.body);
      const backup = await BackupService.requestBackup(deviceId, 'admin');
      res.status(202).json(backup);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async massBackup(req: Request, res: Response) {
    try {
      const { deviceIds } = massBackupSchema.parse(req.body);
      
      const jobs = deviceIds.map(deviceId => ({
        name: 'mass-backup',
        data: { deviceId, requestedBy: 'admin' },
        opts: {
          jobId: `mass-bw-${deviceId}-${Date.now()}`,
          removeOnComplete: true,
        }
      }));

      await massBackupQueue.addBulk(jobs);
      
      res.json({ message: 'Backup massivo enfileirado', count: deviceIds.length });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async getDownloadUrl(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'ID é obrigatório' });
      const url = await BackupService.getSecureDownloadUrl(id);
      res.json({ url });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async restore(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'ID é obrigatório' });
      const result = await BackupService.restoreBackup(id, (req as any).user?.email || 'unknown');
      res.json({ message: 'Restauração iniciada', details: result });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const deviceId = qs(req.params.deviceId);
      if (!deviceId) return res.status(400).json({ error: 'deviceId é obrigatório' });
      const backups = await BackupService.listBackupsByDevice(deviceId);
      res.json(backups);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
