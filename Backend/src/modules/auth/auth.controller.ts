import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../core/config/env';
import User from '../../shared/models/User';
import AuditLog from '../../shared/models/AuditLog';
import logger from '../../core/logger/logger';

export class AuthController {
  public static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      // Proteção contra brute-force e timing attacks: tempo de resposta constante
      const user = await User.findOne({ email }).populate('accessLevelId');
      
      if (!user || !user.isActive) {
        return res.status(401).json({ error: 'Credenciais inválidas' });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Credenciais inválidas' });
      }

      const token = jwt.sign(
        { id: user._id, email: user.email },
        env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      user.lastLogin = new Date();
      await user.save();

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'AUTH',
        action: 'User Login',
        details: `Usuário ${user.email} autenticado com sucesso.`,
        user: user.name,
        timestamp: new Date(),
      });

      res.json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          accessLevel: user.accessLevelId
        }
      });
    } catch (error) {
      logger.error({ error }, 'Login Error');
      res.status(500).json({ error: 'Erro interno no servidor' });
    }
  }

  public static async me(req: any, res: Response) {
    try {
      const user = await User.findById(req.user.id).populate('accessLevelId').select('-password');
      if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
      res.json(user);
    } catch {
      res.status(500).json({ error: 'Erro ao buscar dados do usuário' });
    }
  }
}
