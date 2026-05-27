import { Request, Response } from 'express';
import Credential from '../models/Credential';
import AuditLog from '../models/AuditLog';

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
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(201).json(credential);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create credential' });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      // Omitimos campos sensíveis na listagem por segurança
      const credentials = await Credential.find().select('-password -token');
      res.json(credentials);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch credentials' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await Credential.findByIdAndDelete(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete credential' });
    }
  }
}
