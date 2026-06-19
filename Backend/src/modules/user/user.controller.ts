import { Request, Response } from 'express';
import User from '../../shared/models/User';
import AccessLevel from '../../shared/models/AccessLevel';
import AuditLog from '../../shared/models/AuditLog';

export class UserController {
  public static async list(req: Request, res: Response) {
    try {
      const users = await User.find().populate('accessLevelId').select('-password');
      res.json(users);
    } catch {
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  }

  public static async create(req: Request, res: Response) {
    try {
      const user = new User(req.body);
      await user.save();

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'USER',
        action: 'Create User',
        details: `Usuário ${user.email} criado.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(user);
    } catch {
      res.status(500).json({ error: 'Failed to create user' });
    }
  }

  public static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const user = await User.findByIdAndUpdate(id, req.body, { new: true }).select('-password');
      if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'USER',
        action: 'Update User',
        details: `Usuário ${user.email} atualizado.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json(user);
    } catch {
      res.status(500).json({ error: 'Failed to update user' });
    }
  }

  public static async remove(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const user = await User.findByIdAndDelete(id);
      if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'USER',
        action: 'Delete User',
        details: `Usuário ${user.email} removido.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json({ message: 'Usuário removido com sucesso' });
    } catch {
      res.status(500).json({ error: 'Failed to delete user' });
    }
  }

  public static async listAccessLevels(req: Request, res: Response) {
    try {
      const levels = await AccessLevel.find();
      res.json(levels);
    } catch {
      res.status(500).json({ error: 'Failed to fetch access levels' });
    }
  }
}
