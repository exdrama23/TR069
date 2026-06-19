import { Request, Response } from 'express';
import GenieAcsService from '../integrations/genieacs/genieacs.service';
import AuditLog from '../shared/models/AuditLog';
import { DeviceService } from '../services/DeviceService';
import { qs } from '../core/utils/query';
import { taskSchedulerQueue } from '../queues/scheduler';

class CpeController {
  static async getAll(req: Request, res: Response) {
    try {
      await DeviceService.list(req, res);
    } catch {
      console.error('CpeController Error [getAll]:', error);
      res.status(500).json({ error: 'Failed to fetch devices' });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      await DeviceService.getById(req, res);
    } catch {
      console.error('CpeController Error [getById]:', error);
      res.status(500).json({ error: 'Failed to fetch device details' });
    }
  }

  static async create(req: Request, res: Response) {
    try {
      await DeviceService.create(req, res);
    } catch (error: any) {
      console.error('CpeController Error [create]:', error);
      await AuditLog.create({
        deviceId: 'manual-reg',
        serialNumber: req.body?.serialNumber || 'unknown',
        action: 'Add Device',
        details: `Falha ao adicionar dispositivo: ${error.message}`,
        user: (req as any).user?.email || 'unknown',
        status: 'Falha',
        timestamp: new Date()
      }).catch(() => {});
      res.status(500).json({
        error: 'Falha ao criar dispositivo',
        details: error.message
      });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      await DeviceService.update(req, res);
    } catch {
      res.status(500).json({ error: 'Failed to update device' });
    }
  }

  static async deleteCpe(req: Request, res: Response) {
    try {
      await DeviceService.delete(req, res);
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to delete device', details: error.message });
    }
  }

  static async reboot(req: Request, res: Response) {
    const id = qs(req.params.id);
    if (!id) return res.status(400).json({ error: 'Device ID is required' });
    let serial = id;
    try {
      const summary = await GenieAcsService.getDeviceSummary(id);
      if (!summary) return res.status(404).json({ error: 'Device not found' });
      serial = summary.DeviceID?.SerialNumber || id;

      const result = await GenieAcsService.createTask(id, { name: 'reboot' });

      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Reboot Device',
        details: `Comando enviado (${result.detail})`,
        user: (req as any).user?.email || 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });

      res.json({ message: `Comando de reboot enviado para ${serial}`, status: result.status, detail: result.detail });
    } catch (error: any) {
      console.error('CpeController Error [reboot]:', error.message);
      res.status(500).json({ error: 'Falha ao enviar comando', details: error.message });
    }
  }

  static async sync(req: Request, res: Response) {
    const id = qs(req.params.id);
    if (!id) return res.status(400).json({ error: 'Device ID is required' });
    let serial = id;
    try {
      const summary = await GenieAcsService.getDeviceSummary(id);
      if (!summary) return res.status(404).json({ error: 'Device not found' });
      serial = summary.DeviceID?.SerialNumber || id;

      const result = await GenieAcsService.createTask(id, { name: 'refreshObject', objectName: '' });

      await AuditLog.create({
        deviceId: id,
        serialNumber: serial,
        action: 'Sync Device',
        details: `Sincronização solicitada (${result.detail})`,
        user: (req as any).user?.email || 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });

      res.json({ message: `Tarefa de sincronização criada para ${serial}`, status: result.status });
    } catch (error: any) {
      console.error('CpeController Error [sync]:', error.message);
      res.status(500).json({ error: 'Falha ao sincronizar dispositivo' });
    }
  }

  static async getHealth(req: Request, res: Response) {
    try {
      await DeviceService.getHealth(req, res);
    } catch {
      console.error('CpeController Error [getHealth]:', error);
      res.status(500).json({ error: 'Failed to fetch device health' });
    }
  }

  static async scheduleTask(req: Request, res: Response) {
    try {
      const { deviceId, action, time } = req.body;
      const delay = new Date(time).getTime() - Date.now();

      const job = await taskSchedulerQueue.add(`scheduled_${action}_${deviceId}`, {
        deviceId,
        action,
        timestamp: time
      }, { delay: Math.max(0, delay) });

      await AuditLog.create({
        deviceId,
        serialNumber: 'Scheduled',
        action: `Schedule ${action}`,
        details: `Agendado para: ${new Date(time).toLocaleString()} (Job: ${job.id})`,
        user: (req as any).user?.email || 'admin',
        status: 'Sucesso',
        timestamp: new Date()
      });
      res.json({ message: 'Tarefa agendada com sucesso', jobId: job.id });
    } catch (error: any) {
      res.status(500).json({ error: 'Falha ao agendar tarefa', details: error.message });
    }
  }

  static async getLogs(req: Request, res: Response) {
    try {
      const id = qs(req.params.id);
      if (!id) return res.status(400).json({ error: 'Device ID is required' });
      const logs = await GenieAcsService.getDeviceLogs(id);
      res.json(logs);
    } catch {
      res.status(500).json({ error: 'Falha ao buscar logs do dispositivo' });
    }
  }
}

export default CpeController;
