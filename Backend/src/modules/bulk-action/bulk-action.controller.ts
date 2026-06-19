import { Request, Response } from 'express';
import BulkAction from '../../shared/models/BulkAction';
import AuditLog from '../../shared/models/AuditLog';
import logger from '../../core/logger/logger';
import { qs } from '../../core/utils/query';

export class BulkActionController {
  public static async create(req: Request, res: Response) {
    try {
      const { name, description, type, devicesCount, start, end, payload, deviceIds } = req.body;
      
      if (!name || !type) {
        return res.status(400).json({ error: 'Nome e tipo da ação são obrigatórios' });
      }

      const newAction = new BulkAction({
        name,
        description,
        type,
        devicesCount: devicesCount || 0,
        start: start || '',
        end: end || '',
        payload: payload || '',
        status: 'Programado',
        deviceIds: deviceIds || []
      });

      const savedAction = await newAction.save();

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'BULK',
        action: 'Create Bulk Action',
        details: `Ação em massa "${name}" agendada para ${devicesCount || 0} dispositivos.`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(savedAction);
    } catch (error: any) {
      logger.error({ error }, 'Error creating bulk action');
      const message = error?.errors 
        ? Object.values(error.errors).map((e: any) => e.message).join(', ')
        : error?.message || 'Erro ao criar ação em massa';
      res.status(500).json({ error: message });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const actions = await BulkAction.find().sort({ createdAt: -1 });
      res.json(actions);
    } catch {
      logger.error({ error }, 'Error listing bulk actions');
      res.status(500).json({ error: 'Failed to fetch bulk actions' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'ID is required' });
      await BulkAction.findByIdAndDelete(id);
      res.json({ message: 'Bulk action deleted' });
    } catch {
      res.status(500).json({ error: 'Failed to delete bulk action' });
    }
  }
}
