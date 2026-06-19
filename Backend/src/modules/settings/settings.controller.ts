import { Request, Response } from 'express';
import Settings from '../../shared/models/Settings';
import AuditLog from '../../shared/models/AuditLog';

export class SettingsController {
  public static async get(req: Request, res: Response) {
    try {
      let settings = await Settings.findOne();
      if (!settings) {
        settings = await Settings.create({});
      }
      res.json(settings);
    } catch {
      res.status(500).json({ error: 'Failed to fetch settings' });
    }
  }

  public static async create(req: Request, res: Response) {
    try {
      const existing = await Settings.findOne();
      if (existing) {
        return res.status(409).json({ error: 'Configurações já existem. Use PUT para atualizar.' });
      }
      const settings = await Settings.create(req.body);

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'SETTING',
        action: 'Create System Settings',
        details: `Configurações globais criadas.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(settings);
    } catch {
      res.status(500).json({ error: 'Failed to create settings' });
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
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json(settings);
    } catch {
      res.status(500).json({ error: 'Failed to update settings' });
    }
  }

  public static async remove(req: Request, res: Response) {
    try {
      const settings = await Settings.findOneAndDelete();
      if (!settings) return res.status(404).json({ error: 'Nenhuma configuração encontrada' });

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'SETTING',
        action: 'Delete System Settings',
        details: `Configurações globais removidas.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json({ message: 'Configurações removidas com sucesso' });
    } catch {
      res.status(500).json({ error: 'Failed to delete settings' });
    }
  }
}
