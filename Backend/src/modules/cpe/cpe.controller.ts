import type { Request, Response } from 'express';
import { success, created } from '../../core/utils/response';
import { Auth, RateLimit } from '../../core/middleware/routeConfig';
import { qs } from '../../core/utils/query';
import { AuthRequest } from '../../core/middleware/types';
import { DeviceService } from './cpe.service';
import { CpeDeviceService } from './cpe-device.service';

/**
 * Thin controller — parses request, delegates to service, returns response.
 * Business logic lives in DeviceService (CRUD) and CpeDeviceService (device ops).
 */
export class CpeController {
  // ── CRUD ──────────────────────────────────────────────────────────────

  @Auth()
  static async getAll(req: Request, res: Response) {
    const {
      serialNumber, model, firmware, status,
      ipAddress, pppoeUser, wanMac, productClass, hardwareVersion,
    } = req.query as Record<string, string | undefined>;

    const cpes = await DeviceService.list({
      serialNumber, model, firmware, status,
      ipAddress, pppoeUser, wanMac, productClass, hardwareVersion,
    });

    return success(res, cpes);
  }

  @Auth()
  static async getById(req: Request, res: Response) {
    const id = qs(req.params.id);
    const cpe = await DeviceService.getById(id);
    return success(res, cpe);
  }

  @Auth()
  static async create(req: Request, res: Response) {
    const { serialNumber, modelName, ipAddress, pppoeUser } = req.body;
    const userEmail = (req as AuthRequest).user?.email || 'unknown';

    const result = await DeviceService.create({
      serialNumber, modelName, ipAddress, pppoeUser, userEmail,
    });

    return created(res, result);
  }

  @Auth()
  static async update(req: Request, res: Response) {
    const id = qs(req.params.id);
    const result = await DeviceService.update(id, req.body, (req as AuthRequest).user?.email || 'unknown');
    return success(res, result, 'Device updated successfully');
  }

  @Auth()
  static async deleteCpe(req: Request, res: Response) {
    const id = qs(req.params.id);
    const result = await DeviceService.delete(id, (req as AuthRequest).user?.email || 'unknown');
    return success(res, result, 'Device deleted');
  }

  // ── Device Operations ─────────────────────────────────────────────────

  @Auth()
  @RateLimit({ windowMs: 1 * 60 * 1000, max: 10, message: 'Muitas ações neste dispositivo. Limite: 10/minuto.' })
  static async reboot(req: Request, res: Response) {
    const id = qs(req.params.id);
    const userEmail = (req as AuthRequest).user?.email || 'admin';
    const result = await CpeDeviceService.reboot(id, userEmail);
    res.json(result);
  }

  @Auth()
  @RateLimit({ windowMs: 1 * 60 * 1000, max: 10, message: 'Muitas ações neste dispositivo. Limite: 10/minuto.' })
  static async sync(req: Request, res: Response) {
    const id = qs(req.params.id);
    const userEmail = (req as AuthRequest).user?.email || 'admin';
    const result = await CpeDeviceService.sync(id, userEmail);
    res.json(result);
  }

  // ── Monitoring / Query ────────────────────────────────────────────────

  @Auth()
  static async getHealth(req: Request, res: Response) {
    const id = qs(req.params.id);
    const health = await DeviceService.getHealth(id);
    return success(res, health);
  }

  @Auth()
  static async getLogs(req: Request, res: Response) {
    const id = qs(req.params.id);
    const logs = await CpeDeviceService.getLogs(id);
    res.json(logs);
  }

  // ── Scheduling ────────────────────────────────────────────────────────

  @Auth()
  static async scheduleTask(req: Request, res: Response) {
    const { deviceId, action, time } = req.body;
    const userEmail = (req as AuthRequest).user?.email || 'admin';
    const result = await CpeDeviceService.scheduleTask({ deviceId, action, time, userEmail });
    res.json(result);
  }
}

export default CpeController;
