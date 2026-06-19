import { Request, Response } from 'express';
import Profile from '../../shared/models/Profile';
import AuditLog from '../../shared/models/AuditLog';

export class ProfileController {
  public static async create(req: Request, res: Response) {
    try {
      const profile = new Profile(req.body);
      await profile.save();
      
      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'PROF',
        action: 'Create Profile',
        details: `Perfil de configuração "${profile.name}" criado com ${profile.parameters.length} parâmetros.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(profile);
    } catch {
      res.status(500).json({ error: 'Failed to create profile' });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const profiles = await Profile.find().sort({ name: 1 });
      res.json(profiles);
    } catch {
      res.status(500).json({ error: 'Failed to fetch profiles' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await Profile.findByIdAndDelete(id);
      res.status(204).send();
    } catch {
      res.status(500).json({ error: 'Failed to delete profile' });
    }
  }
}
