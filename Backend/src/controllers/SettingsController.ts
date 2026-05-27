import { Request, Response } from 'express';
import Settings from '../models/Settings';
import AuditLog from '../models/AuditLog';

export class SettingsController {
  public static async get(req: Request, res: Response) {
    try {
      let settings = await Settings.findOne();
      if (!settings) {
        settings = await Settings.create({});
      }
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch settings' });
    }
  }

  public static async update(req: Request, res: Response) {
    try {
      let settings = await Settings.findOne();
      if (!settings) {
        settings = new Settings(req.body);
      } else {
        Object.assign(settings, req.body);
      }
      await settings.save();
      
      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'SETTING',
        action: 'Update System Settings',
        details: `Configurações globais atualizadas.`,
        user: 'admin',
        timestamp: new Date(),
      });

      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update settings' });
    }
  }
}
