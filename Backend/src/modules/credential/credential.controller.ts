import { Request, Response } from 'express';
import Credential from '../../shared/models/Credential';
import AuditLog from '../../shared/models/AuditLog';
import { qs } from '../../core/utils/query';

export class CredentialController {
  public static async create(req: Request, res: Response) {
    try {
      const credential = new Credential(req.body);
      await credential.save();
      
      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'CRED',
        action: 'Create Credential',
        details: `Credencial "${credential.name}" (${credential.type}) criada.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(credential);
    } catch {
      res.status(500).json({ error: 'Failed to create credential' });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const credentials = await Credential.find().select('-password -token');
      res.json(credentials);
    } catch {
      res.status(500).json({ error: 'Failed to fetch credentials' });
    }
  }

  public static async getById(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'ID is required' });
      const credential = await Credential.findById(id);
      if (!credential) return res.status(404).json({ error: 'Credential not found' });
      res.json(credential);
    } catch {
      res.status(500).json({ error: 'Failed to fetch credential' });
    }
  }

  public static async update(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'ID is required' });
      
      const credential = await Credential.findByIdAndUpdate(id, req.body, { new: true });
      if (!credential) return res.status(404).json({ error: 'Credential not found' });

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'CRED',
        action: 'Update Credential',
        details: `Credencial "${credential.name}" (${credential.type}) atualizada.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json(credential);
    } catch {
      res.status(500).json({ error: 'Failed to update credential' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'ID is required' });
      await Credential.findByIdAndDelete(id);
      res.status(204).send();
    } catch {
      res.status(500).json({ error: 'Failed to delete credential' });
    }
  }
}
