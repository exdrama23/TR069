import { Request, Response } from 'express';
import User from '../models/User';
import AccessLevel from '../models/AccessLevel';
import AuditLog from '../models/AuditLog';

export class UserController {
  public static async list(req: Request, res: Response) {
    try {
      const users = await User.find().populate('accessLevelId').select('-password');
      res.json(users);
    } catch (error) {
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
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(201).json(user);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create user' });
    }
  }

  public static async listAccessLevels(req: Request, res: Response) {
    try {
      const levels = await AccessLevel.find();
      res.json(levels);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch access levels' });
    }
  }
}
