import { Request, Response } from 'express';
import { z } from 'zod';
import { FirmwareService } from './firmware.service';
import { firmwareUpdateQueue } from '../../queues/firmwareQueue';
import AuditLog from '../../shared/models/AuditLog';
import Firmware from '../../shared/models/Firmware';
import logger from '../../core/logger/logger';

const bulkUpdateSchema = z.object({
  firmwareId: z.string().uuid().or(z.string().length(24)), // Suporta UUID ou MongoDB ObjectId
  deviceIds: z.array(z.string()).min(1),
});

const uploadSchema = z.object({
  vendor: z.string(),
  productClass: z.string(),
  hardwareVersion: z.string(),
  softwareVersion: z.string(),
  md5Checksum: z.string(),
});

type BulkUpdateRequest = {
  firmwareId: string;
  deviceIds: string[];
};

export class FirmwareController {
  // 1. Registro de Novo Firmware (Metadados após upload S3)
  public static async uploadMetadata(req: Request, res: Response) {
    try {
      const file = (req as any).file as Express.Multer.File | undefined;
      if (!file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { vendor, productClass, hardwareVersion, softwareVersion, md5Checksum } = uploadSchema.parse(req.body);
      
      const uploadedBy: string = (req.body.uploadedBy as string | undefined) ?? 'admin';

      const firmware = await Firmware.create({
        vendor,
        productClass,
        hardwareVersion,
        softwareVersion,
        md5Checksum,
        fileUrl: file.path,
        fileName: file.filename,
        fileSize: file.size,
        uploadedBy,
      });

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'FW-UPLOAD',
        action: 'Firmware Uploaded',
        details: `Novo firmware registrado: ${String(firmware._id)}. Vendor: ${vendor}, Versão: ${softwareVersion}`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json({
        message: 'Firmware metadata registered successfully',
        firmwareId: firmware._id,
      });
    } catch (error: any) {
      logger.error({ error: error.message }, 'Upload Metadata Failed');
      res.status(400).json({ error: error.message });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const firmwares = await Firmware.find().sort({ createdAt: -1 });
      res.json(firmwares);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  // 2. Disparo de Atualização em Massa
  public static async bulkUpdate(req: Request, res: Response) {
    try {
      const { firmwareId, deviceIds } = bulkUpdateSchema.parse(req.body) as BulkUpdateRequest;
      
      if (deviceIds.length === 0) {
        return res.status(400).json({ error: 'At least one device ID is required' });
      }

      const firstDevice = deviceIds[0];
      if (!firstDevice) {
        return res.status(400).json({ error: 'Lista de dispositivos vazia' });
      }
      await FirmwareService.validateUpgrade(firstDevice, firmwareId);

      // Enfileiramento Massivo
      const jobs = deviceIds.map(deviceId => ({
        name: 'firmware-upgrade',
        data: { deviceId, firmwareId },
        opts: {
          jobId: `fw-${firmwareId}-${deviceId}`, 
          removeOnComplete: true,
        }
      }));

      await firmwareUpdateQueue.addBulk(jobs);

      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'BULK-FW',
        action: 'Bulk Firmware Upgrade Started',
        details: `Disparada atualização para ${deviceIds.length} dispositivos. ID Firmware: ${firmwareId}`,
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.json({ 
        message: 'Atualização em massa enfileirada com sucesso', 
        count: deviceIds.length 
      });
    } catch (error: any) {
      logger.error({ error: error.message }, 'Bulk Update Failed');
      res.status(400).json({ error: error.message });
    }
  }
}
